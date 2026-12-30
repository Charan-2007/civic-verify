import json
import logging
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import AsyncGenerator

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.auth import create_access_token, get_current_admin, verify_password
from app.cache import query_cache
from app.config import settings
from app.database import Base, engine, get_db
from app.models import Amendment, AuditLog, Clause, Document, EvalRun, User
from app.pdf_parser import extract_clauses_from_pdf
from app.rag import embed_batch, run_rag_query
from app.schemas import (
    AmendmentRelation,
    DocumentListItem,
    DocumentUploadResponse,
    EvalResponse,
    HealthResponse,
    LoginRequest,
    QueryRequest,
    QueryResponse,
    QuotaResponse,
    TokenResponse,
)
from app.vector_store import vector_store

logger = logging.getLogger(__name__)

# In-memory sliding window tracker for failed login attempts per IP
_failed_logins: dict[str, deque[float]] = defaultdict(deque)


def _check_login_rate_limit(ip: str) -> None:
    now = time.monotonic()
    cutoff = now - settings.LOGIN_WINDOW_SECONDS
    attempts = _failed_logins[ip]
    while attempts and attempts[0] < cutoff:
        attempts.popleft()
    if len(attempts) >= settings.LOGIN_MAX_ATTEMPTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please wait a few minutes and try again.",
        )


def _record_login_failure(ip: str) -> None:
    _failed_logins[ip].append(time.monotonic())


def _clear_login_failures(ip: str) -> None:
    _failed_logins.pop(ip, None)


def _corpus_version(db: Session) -> str:
    doc_count = db.query(func.count(Document.id)).scalar() or 0
    max_doc_id = db.query(func.max(Document.id)).scalar() or 0
    amend_count = db.query(func.count(Amendment.id)).scalar() or 0
    return f"{doc_count}-{max_doc_id}-{amend_count}"


def _is_demo_document(doc: Document) -> bool:
    return (doc.title or "").startswith(
        (
            "Municipal Property Tax Circular 2025",
            "Water Supply & Borewell Licensing Guidelines 2025",
            "Property Tax Amendment Circular 2026",
        )
    ) or "Demo document" in (doc.title or "")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    settings.validate_production_security()
    Base.metadata.create_all(bind=engine)
    # Auto-rebuild ChromaDB index on startup if ephemeral storage was wiped (e.g., Render Free restart)
    if settings.gemini_configured:
        from app.database import SessionLocal

        db = SessionLocal()
        try:
            clauses = db.query(Clause).all()
            if clauses and vector_store.indexed_count() < len(clauses):
                logger.info(
                    "ChromaDB has %d indexed vs %d DB clauses — rebuilding index...",
                    vector_store.indexed_count(),
                    len(clauses),
                )
                doc_map = {d.id: d for d in db.query(Document).all()}
                texts = [c.text for c in clauses]
                embeddings = embed_batch(texts, task_type="RETRIEVAL_DOCUMENT")
                payload_items = [
                    {
                        "chroma_id": c.chroma_id,
                        "clause_id": c.id,
                        "document_id": c.document_id,
                        "document_title": doc_map[c.document_id].title if c.document_id in doc_map else "",
                        "clause_ref": c.clause_ref,
                        "page": c.page,
                        "effective_date": doc_map[c.document_id].effective_date if c.document_id in doc_map else "",
                        "doc_status": doc_map[c.document_id].status if c.document_id in doc_map else "active",
                        "text": c.text,
                    }
                    for c in clauses
                ]
                vector_store.upsert_clauses(payload_items, embeddings)
                logger.info("ChromaDB auto-rebuild complete (%d clauses indexed).", len(clauses))
        except Exception as exc:
            logger.warning("ChromaDB startup auto-rebuild skipped: %s", exc)
        finally:
            db.close()

    await query_cache.connect()
    try:
        yield
    finally:
        await query_cache.close()


app = FastAPI(
    title="CivicVerify API",
    description="Grounded municipal circular & policy verification backend with verbatim citations.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def _fresh_queries_today(db: Session, ip_address: str) -> int:
    start_of_day = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    if settings.is_sqlite:
        start_of_day = start_of_day.replace(tzinfo=None)
    count = (
        db.query(func.count(AuditLog.id))
        .filter(
            AuditLog.ip_address == ip_address,
            AuditLog.action == "query",
            AuditLog.cached.is_(False),
            AuditLog.created_at >= start_of_day,
        )
        .scalar()
    )
    return int(count or 0)


def _next_reset_iso() -> str:
    tomorrow = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
    return tomorrow.isoformat()


@app.get("/api/quota", response_model=QuotaResponse)
def get_quota(request: Request, db: Session = Depends(get_db)) -> QuotaResponse:
    ip = _client_ip(request)
    used = _fresh_queries_today(db, ip)
    limit = settings.DAILY_QUERY_LIMIT
    remaining = max(0, limit - used)
    return QuotaResponse(
        limit=limit,
        used=used,
        remaining=remaining,
        reset_at=_next_reset_iso(),
    )


@app.get("/api/health", response_model=HealthResponse)
async def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    doc_count: int | None = None
    active_doc_count: int | None = None
    try:
        db.execute(text("SELECT 1"))
        db_status = "ok"
        doc_count = int(db.query(func.count(Document.id)).scalar() or 0)
        active_doc_count = int(
            db.query(func.count(Document.id)).filter(Document.status == "active").scalar() or 0
        )
    except Exception as exc:
        db_status = f"error: {exc}"

    chroma_status = vector_store.health_status()
    redis_status = await query_cache.health_status()

    return HealthResponse(
        db=db_status,
        chroma=chroma_status,
        redis=redis_status,
        gemini_configured=settings.gemini_configured,
        doc_count=doc_count,
        active_doc_count=active_doc_count,
    )


@app.post("/api/query", response_model=QueryResponse)
async def query_circulars(
    payload: QueryRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ip = _client_ip(request)
    used_today = _fresh_queries_today(db, ip)
    remaining = max(0, settings.DAILY_QUERY_LIMIT - used_today)
    corpus_ver = _corpus_version(db)

    # Check cache first — cached/repeat queries do NOT consume daily quota
    cached_payload = await query_cache.get(payload.lang, payload.query, corpus_ver)
    if cached_payload is not None:
        log = AuditLog(
            ip_address=ip,
            query_text=payload.query,
            lang=payload.lang,
            status=str(cached_payload.get("status", "verified")),
            cached=True,
            action="query",
        )
        db.add(log)
        db.commit()

        result = dict(cached_payload)
        result["cached"] = True
        result["remaining_quota"] = remaining
        return QueryResponse(**result)

    # Enforce daily fresh AI query limit per IP
    if used_today >= settings.DAILY_QUERY_LIMIT:
        reset_at = _next_reset_iso()
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={
                "detail": (
                    f"Daily limit of {settings.DAILY_QUERY_LIMIT} fresh queries reached for your IP. "
                    f"Quota resets at {reset_at}. Repeat questions are still free from cache."
                ),
                "remaining_quota": 0,
                "limit": settings.DAILY_QUERY_LIMIT,
                "reset_at": reset_at,
            },
        )

    response = run_rag_query(db=db, query=payload.query, lang=payload.lang)
    new_remaining = max(0, settings.DAILY_QUERY_LIMIT - (used_today + 1))
    response.cached = False
    response.remaining_quota = new_remaining

    # Store response in corpus-versioned cache for repeat queries
    await query_cache.set(payload.lang, payload.query, response.model_dump(), corpus_ver)

    log = AuditLog(
        ip_address=ip,
        query_text=payload.query,
        lang=payload.lang,
        status=response.status,
        cached=False,
        action="query",
    )
    db.add(log)
    db.commit()

    return response


@app.post("/api/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)) -> TokenResponse:
    ip = _client_ip(request)
    _check_login_rate_limit(ip)

    email = payload.email.strip().lower()
    user = db.query(User).filter(func.lower(User.email) == email).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        _record_login_failure(ip)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    _clear_login_failures(ip)
    token = create_access_token(user)
    return TokenResponse(access_token=token, token_type="bearer")


@app.get("/api/admin/documents", response_model=list[DocumentListItem])
def list_documents(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> list[DocumentListItem]:
    rows = (
        db.query(Document, func.count(Clause.id).label("clause_count"))
        .outerjoin(Clause, Clause.document_id == Document.id)
        .group_by(Document.id)
        .order_by(Document.effective_date.desc(), Document.id.desc())
        .all()
    )
    return [
        DocumentListItem(
            id=doc.id,
            title=doc.title,
            effective_date=doc.effective_date,
            status="active" if doc.status == "active" else "superseded",
            amendment_relation=doc.amendment_relation if doc.amendment_relation in {"none", "amends", "replaces", "repeals"} else "none",
            supersedes_id=doc.supersedes_id,
            clause_count=int(clause_count or 0),
            is_demo=_is_demo_document(doc),
        )
        for doc, clause_count in rows
    ]


@app.post(
    "/api/admin/documents",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(...),
    effective_date: str = Form(...),
    relation_type: AmendmentRelation = Form("none"),
    target_doc_id: int | None = Form(None),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> DocumentUploadResponse:
    filename = file.filename or "uploaded.pdf"
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are supported.",
        )

    clean_title = title.strip()
    if not clean_title:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Circular title cannot be empty.",
        )

    pdf_bytes = await file.read()
    if not pdf_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded PDF file is empty.",
        )
    if not pdf_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is not a valid PDF document (invalid file header).",
        )
    max_bytes = 20 * 1024 * 1024
    if len(pdf_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Uploaded PDF exceeds the 20 MB limit.",
        )

    target_doc: Document | None = None
    if relation_type != "none":
        if target_doc_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="target_doc_id is required when relation_type is amends, replaces, or repeals.",
            )
        target_doc = db.get(Document, target_doc_id)
        if target_doc is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Target document {target_doc_id} not found.",
            )

    extracted_clauses = extract_clauses_from_pdf(pdf_bytes)
    if not extracted_clauses:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract readable text clauses from the uploaded PDF.",
        )

    doc = Document(
        title=clean_title,
        filename=filename,
        effective_date=effective_date.strip(),
        status="active",
        amendment_relation=relation_type,
        supersedes_id=target_doc.id if target_doc is not None else None,
    )
    db.add(doc)
    db.flush()  # populate doc.id

    db_clauses: list[Clause] = []
    for idx, item in enumerate(extracted_clauses, start=1):
        chroma_id = f"doc{doc.id}_clause{idx}"
        clause = Clause(
            document_id=doc.id,
            clause_ref=item["clause_ref"],
            page=item["page"],
            text=item["text"],
            chroma_id=chroma_id,
        )
        db.add(clause)
        db_clauses.append(clause)
    db.flush()

    if target_doc is not None:
        amendment = Amendment(
            amending_doc_id=doc.id,
            target_doc_id=target_doc.id,
            relation_type=relation_type,
            summary=f"{doc.title} {relation_type} {target_doc.title}.",
            effective_date=doc.effective_date,
        )
        db.add(amendment)
        # Partial amendments ("amends") keep the target document and its unchanged clauses active.
        # Only full "replaces" / "repeals" mark the entire target circular superseded.
        if relation_type in {"replaces", "repeals"}:
            target_doc.status = "superseded"
            vector_store.update_document_status(target_doc.id, "superseded")
            db.add(
                AuditLog(
                    ip_address=_client_ip(request),
                    query_text=f"Status changed to superseded: {target_doc.title} (by {doc.title})",
                    lang="EN",
                    status="superseded",
                    cached=False,
                    user_id=admin.id,
                    action="admin_status_change",
                )
            )

    audit = AuditLog(
        ip_address=_client_ip(request),
        query_text=f"Uploaded circular: {doc.title}",
        lang="EN",
        status="uploaded",
        cached=False,
        user_id=admin.id,
        action="admin_upload",
    )
    db.add(audit)
    db.commit()
    db.refresh(doc)

    # Index new clauses into ChromaDB when Gemini API key is configured
    indexed_msg = "Stored in database (ChromaDB embedding skipped: GEMINI_API_KEY not configured)."
    if settings.gemini_configured:
        try:
            texts = [c.text for c in db_clauses]
            embeddings = embed_batch(texts, task_type="RETRIEVAL_DOCUMENT")
            payload_items = [
                {
                    "chroma_id": c.chroma_id,
                    "clause_id": c.id,
                    "document_id": doc.id,
                    "document_title": doc.title,
                    "clause_ref": c.clause_ref,
                    "page": c.page,
                    "effective_date": doc.effective_date,
                    "doc_status": doc.status,
                    "text": c.text,
                }
                for c in db_clauses
            ]
            if vector_store.upsert_clauses(payload_items, embeddings):
                indexed_msg = f"Extracted and indexed {len(db_clauses)} clauses into ChromaDB."
        except Exception as exc:
            logger.warning("Failed to embed/index uploaded document %s: %s", doc.id, exc)
            indexed_msg = f"Stored {len(db_clauses)} clauses in DB (ChromaDB indexing warning: {exc})."

    # Invalidate cached answers (memory + Redis) so newly uploaded circulars take effect immediately
    await query_cache.clear_all()

    return DocumentUploadResponse(
        id=doc.id,
        title=doc.title,
        filename=doc.filename,
        effective_date=doc.effective_date,
        status="active",
        amendment_relation=relation_type,
        supersedes_id=doc.supersedes_id,
        clause_count=len(db_clauses),
        is_demo=_is_demo_document(doc),
        message=indexed_msg,
    )


@app.delete("/api/documents/{doc_id}")
@app.delete("/api/admin/documents/{doc_id}")
async def delete_document(
    doc_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
) -> dict:
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document {doc_id} not found.",
        )

    title = doc.title
    target_doc_id = doc.supersedes_id
    clauses = db.query(Clause).filter(Clause.document_id == doc.id).all()
    chroma_ids = [c.chroma_id for c in clauses]

    # Remove amendment links and clauses, then delete document
    db.query(Amendment).filter(
        (Amendment.amending_doc_id == doc.id) | (Amendment.target_doc_id == doc.id)
    ).delete(synchronize_session=False)
    db.query(Clause).filter(Clause.document_id == doc.id).delete(synchronize_session=False)
    db.delete(doc)
    db.flush()

    restored_doc_id: int | None = None
    if target_doc_id is not None:
        target_doc = db.query(Document).filter(Document.id == target_doc_id).first()
        if target_doc is not None and target_doc.status == "superseded":
            other_active_superseder = (
                db.query(Amendment)
                .join(Document, Document.id == Amendment.amending_doc_id)
                .filter(
                    Amendment.target_doc_id == target_doc_id,
                    Amendment.relation_type.in_(["replaces", "repeals"]),
                    Document.status == "active",
                )
                .first()
            )
            if other_active_superseder is None:
                target_doc.status = "active"
                restored_doc_id = target_doc.id
                vector_store.update_document_status(target_doc.id, "active")

    db.add(
        AuditLog(
            ip_address=_client_ip(request),
            query_text=f"Deleted circular: {title} (id={doc_id})",
            lang="EN",
            status="deleted",
            cached=False,
            user_id=admin.id,
            action="admin_delete",
        )
    )
    db.commit()

    vector_store.delete_document_clauses(doc_id, chroma_ids)
    await query_cache.clear_all()

    return {
        "deleted_id": doc_id,
        "title": title,
        "restored_doc_id": restored_doc_id,
        "message": f"Deleted '{title}' and removed {len(chroma_ids)} indexed clauses.",
    }


_EVAL_RESULTS_PATH = Path(__file__).resolve().parent.parent / "eval_results.json"


@app.get("/api/eval", response_model=EvalResponse)
def get_eval_metrics(db: Session = Depends(get_db)) -> EvalResponse:
    if _EVAL_RESULTS_PATH.exists():
        try:
            data = json.loads(_EVAL_RESULTS_PATH.read_text(encoding="utf-8"))
            if isinstance(data, dict) and data.get("measured") is True:
                return EvalResponse(**data)
        except Exception as exc:
            logger.warning("Failed to read eval_results.json: %s", exc)

    latest = db.query(EvalRun).order_by(EvalRun.updated_at.desc(), EvalRun.id.desc()).first()
    if latest is None:
        return EvalResponse(measured=False, total_questions=0)

    return EvalResponse(
        measured=True,
        top3_retrieval=latest.top3_retrieval,
        claim_faithfulness=latest.claim_faithfulness,
        exact_quote_match=latest.exact_quote_match,
        total_questions=latest.total_questions,
        updated_at=latest.updated_at,
    )


_TTS_VOICES = {
    "EN": "en-IN-NeerjaNeural",
    "TE": "te-IN-ShrutiNeural",
    "HI": "hi-IN-SwaraNeural",
    "TA": "ta-IN-PallaviNeural",
    "KN": "kn-IN-SapnaNeural",
}


@app.post("/api/tts")
async def synthesize_speech(request: Request):
    """Stream natural neural MP3 speech via edge-tts for the given text and language."""
    from fastapi.responses import StreamingResponse
    from pydantic import BaseModel

    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload.")

    text_input = str((payload or {}).get("text") or "").strip()[:1800]
    lang = str((payload or {}).get("lang") or "EN").strip().upper()
    if not text_input:
        raise HTTPException(status_code=400, detail="Text is required.")
    voice = _TTS_VOICES.get(lang, _TTS_VOICES["EN"])

    try:
        import edge_tts

        communicate = edge_tts.Communicate(text_input, voice)

        async def audio_stream():
            async for chunk in communicate.stream():
                if chunk.get("type") == "audio" and chunk.get("data"):
                    yield chunk["data"]

        return StreamingResponse(
            audio_stream(),
            media_type="audio/mpeg",
            headers={"Cache-Control": "public, max-age=3600"},
        )
    except Exception as exc:
        logger.error("TTS synthesis failed (lang=%s voice=%s type=%s): %s", lang, voice, type(exc).__name__, exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Neural TTS unavailable ({type(exc).__name__}); use browser speech fallback.",
        )
