import logging
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.models import Amendment, Clause, Document

logger = logging.getLogger(__name__)

COLLECTION_NAME = "civicverify_clauses"

_STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "in", "on", "at", "to", "for", "of", "with", "by", "from", "as", "or",
    "and", "if", "it", "this", "that", "these", "those", "what", "which",
    "who", "whom", "when", "where", "why", "how", "can", "could", "should",
    "would", "will", "shall", "may", "might", "do", "does", "did", "have",
    "has", "had", "my", "our", "your", "their", "about", "me", "us", "i",
    "you", "please", "tell", "give", "get", "know", "much", "many",
}


def today_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def is_effective_as_of(effective_date: str | None, as_of_date: str) -> bool:
    eff = (effective_date or "").strip()
    if not eff:
        return True
    return eff <= as_of_date


def l2_normalize(vector: list[float] | np.ndarray) -> list[float]:
    arr = np.asarray(vector, dtype=np.float32)
    norm = float(np.linalg.norm(arr))
    if norm > 0.0:
        arr = arr / norm
    return arr.tolist()


class VectorStore:
    """Persistent ChromaDB wrapper with offline keyword/DB fallback."""

    def __init__(self) -> None:
        self._client: Any = None
        self._collection: Any = None
        self._init_error: str | None = None

    def _ensure_collection(self) -> Any:
        if self._collection is not None:
            return self._collection
        try:
            import chromadb

            chroma_path = Path(settings.CHROMA_DIR)
            chroma_path.mkdir(parents=True, exist_ok=True)
            self._client = chromadb.PersistentClient(path=str(chroma_path))
            self._collection = self._client.get_or_create_collection(
                name=COLLECTION_NAME,
                metadata={"hnsw:space": "cosine"},
            )
            self._init_error = None
            return self._collection
        except Exception as exc:
            self._init_error = str(exc)
            logger.warning("ChromaDB initialization failed: %s", exc)
            return None

    def health_status(self) -> str:
        col = self._ensure_collection()
        if col is None:
            return f"error: {self._init_error or 'unavailable'}"
        try:
            count = col.count()
            return f"ok ({count} indexed)"
        except Exception as exc:
            return f"error: {exc}"

    def upsert_clauses(
        self,
        items: list[dict[str, Any]],
        embeddings: list[list[float]],
    ) -> bool:
        """Upsert clauses and their L2-normalized embeddings into ChromaDB."""
        col = self._ensure_collection()
        if col is None or not items:
            return False

        normalized = [l2_normalize(vec) for vec in embeddings]
        ids = [item["chroma_id"] for item in items]
        documents = [item["text"] for item in items]
        metadatas = [
            {
                "clause_id": int(item["clause_id"]),
                "document_id": int(item["document_id"]),
                "document_title": str(item["document_title"]),
                "clause_ref": str(item["clause_ref"]),
                "page": int(item["page"]),
                "effective_date": str(item["effective_date"]),
                "doc_status": str(item["doc_status"]),
            }
            for item in items
        ]

        col.upsert(
            ids=ids,
            embeddings=normalized,
            documents=documents,
            metadatas=metadatas,
        )
        return True

    def indexed_count(self) -> int:
        col = self._ensure_collection()
        if col is None:
            return 0
        try:
            return int(col.count())
        except Exception:
            return 0

    def delete_document_clauses(self, document_id: int, chroma_ids: list[str] | None = None) -> None:
        col = self._ensure_collection()
        if col is None:
            return
        try:
            ids_to_delete: list[str] = list(chroma_ids or [])
            if not ids_to_delete:
                existing = col.get(where={"document_id": int(document_id)})
                ids_to_delete = list(existing.get("ids") or [])
            if ids_to_delete:
                col.delete(ids=ids_to_delete)
        except Exception as exc:
            logger.warning("Failed to delete Chroma vectors for doc %s: %s", document_id, exc)

    def update_document_status(self, document_id: int, new_status: str) -> None:
        col = self._ensure_collection()
        if col is None:
            return
        try:
            existing = col.get(where={"document_id": int(document_id)}, include=["metadatas"])
            ids = existing.get("ids") or []
            metadatas = existing.get("metadatas") or []
            if not ids:
                return
            updated_metas = []
            for meta in metadatas:
                m = dict(meta or {})
                m["doc_status"] = new_status
                updated_metas.append(m)
            col.update(ids=ids, metadatas=updated_metas)
        except Exception as exc:
            logger.warning("Failed to update Chroma metadata status for doc %s: %s", document_id, exc)

    def query_by_embedding(
        self,
        query_embedding: list[float],
        top_k: int = 6,
        as_of_date: str | None = None,
    ) -> list[dict[str, Any]]:
        col = self._ensure_collection()
        if col is None:
            return []
        try:
            if col.count() == 0:
                return []
            normalized = l2_normalize(query_embedding)
            results = col.query(
                query_embeddings=[normalized],
                n_results=min(max(top_k * 2, top_k), col.count()),
                include=["documents", "metadatas", "distances"],
            )
        except Exception as exc:
            logger.warning("ChromaDB query failed: %s", exc)
            return []

        cutoff = as_of_date or today_iso()
        ids = (results.get("ids") or [[]])[0]
        docs = (results.get("documents") or [[]])[0]
        metas = (results.get("metadatas") or [[]])[0]
        distances = (results.get("distances") or [[]])[0]

        hits: list[dict[str, Any]] = []
        for cid, text, meta, dist in zip(ids, docs, metas, distances):
            meta = meta or {}
            eff_date = str(meta.get("effective_date", ""))
            if not is_effective_as_of(eff_date, cutoff):
                continue
            similarity = max(0.0, 1.0 - float(dist))
            hits.append(
                {
                    "chroma_id": cid,
                    "clause_id": int(meta.get("clause_id", 0)),
                    "document_id": int(meta.get("document_id", 0)),
                    "document_title": str(meta.get("document_title", "")),
                    "clause_ref": str(meta.get("clause_ref", "")),
                    "page": int(meta.get("page", 1)),
                    "effective_date": eff_date,
                    "doc_status": str(meta.get("doc_status", "active")),
                    "text": text or "",
                    "score": similarity,
                }
            )
        return hits[:top_k]


def tokenize_keywords(text: str) -> set[str]:
    """Unicode-aware keyword tokenizer supporting English + Indic scripts."""
    tokens = re.findall(r"\w+", (text or "").lower(), flags=re.UNICODE)
    return {t for t in tokens if len(t) >= 2 and t not in _STOP_WORDS}


def keyword_search_db(
    db: Session,
    query: str,
    top_k: int = 6,
    as_of_date: str | None = None,
) -> list[dict[str, Any]]:
    """Keyword/DB scoring with future-dated circular filtering."""
    query_tokens = tokenize_keywords(query)
    if not query_tokens:
        return []

    cutoff = as_of_date or today_iso()
    clauses = (
        db.query(Clause)
        .options(joinedload(Clause.document))
        .all()
    )

    scored: list[tuple[float, Clause]] = []
    for clause in clauses:
        doc: Document | None = clause.document
        if doc is None:
            continue
        if not is_effective_as_of(doc.effective_date, cutoff):
            continue

        haystack = f"{doc.title} {clause.clause_ref} {clause.text}".lower()
        haystack_tokens = tokenize_keywords(haystack)
        if not haystack_tokens:
            continue

        overlap = query_tokens.intersection(haystack_tokens)
        if not overlap:
            continue

        score = len(overlap) / max(len(query_tokens), 1)
        title_tokens = tokenize_keywords(f"{doc.title} {clause.clause_ref}")
        title_overlap = query_tokens.intersection(title_tokens)
        score += 0.15 * len(title_overlap)

        for token in overlap:
            if token in haystack:
                score += 0.05

        # Prefer active over superseded when scores tie
        if doc.status == "active":
            score += 0.05

        scored.append((score, clause))

    scored.sort(key=lambda pair: (pair[0], pair[1].document.effective_date), reverse=True)

    hits: list[dict[str, Any]] = []
    for score, clause in scored[:top_k]:
        doc = clause.document
        hits.append(
            {
                "chroma_id": clause.chroma_id,
                "clause_id": clause.id,
                "document_id": doc.id,
                "document_title": doc.title,
                "clause_ref": clause.clause_ref,
                "page": clause.page,
                "effective_date": doc.effective_date,
                "doc_status": doc.status,
                "text": clause.text,
                "score": float(score),
            }
        )
    return hits


def hybrid_search(
    db: Session,
    query: str,
    query_embedding: list[float] | None = None,
    top_k: int = 6,
    as_of_date: str | None = None,
) -> list[dict[str, Any]]:
    """Fuse keyword and vector similarity results, filtering future-dated circulars."""
    cutoff = as_of_date or today_iso()
    kw_hits = keyword_search_db(db, query, top_k=top_k * 2, as_of_date=cutoff)
    vec_hits: list[dict[str, Any]] = []
    if query_embedding is not None:
        vec_hits = vector_store.query_by_embedding(
            query_embedding,
            top_k=top_k * 2,
            as_of_date=cutoff,
        )

    if not vec_hits:
        return kw_hits[:top_k]
    if not kw_hits:
        return vec_hits[:top_k]

    max_kw = max((h["score"] for h in kw_hits), default=1.0) or 1.0
    fused: dict[int, dict[str, Any]] = {}

    for h in vec_hits:
        cid = h["clause_id"]
        entry = dict(h)
        entry["score"] = 0.65 * h["score"]
        fused[cid] = entry

    for h in kw_hits:
        cid = h["clause_id"]
        kw_norm = h["score"] / max_kw
        if cid in fused:
            fused[cid]["score"] += 0.35 * kw_norm
        else:
            entry = dict(h)
            entry["score"] = 0.35 * kw_norm
            fused[cid] = entry

    ranked = sorted(
        fused.values(),
        key=lambda item: (
            item["score"],
            1 if item["doc_status"] == "active" else 0,
            item["effective_date"],
        ),
        reverse=True,
    )
    return ranked[:top_k]


def expand_with_amendment_pairs(
    db: Session,
    hits: list[dict[str, Any]],
    as_of_date: str | None = None,
) -> tuple[list[dict[str, Any]], bool]:
    """Ensure active amending docs and superseded targets are paired without applying future rules."""
    if not hits:
        return hits, False

    cutoff = as_of_date or today_iso()
    seen_clause_ids = {h["clause_id"] for h in hits}
    doc_ids = {h["document_id"] for h in hits}

    amendments = (
        db.query(Amendment)
        .filter(
            (Amendment.amending_doc_id.in_(doc_ids))
            | (Amendment.target_doc_id.in_(doc_ids))
        )
        .all()
    )

    # Filter out future-dated amendments
    effective_amendments = [
        am for am in amendments if is_effective_as_of(am.effective_date, cutoff)
    ]

    has_amendment = bool(effective_amendments)
    if not has_amendment:
        statuses = {h["doc_status"] for h in hits}
        return hits, ("superseded" in statuses)

    paired_doc_ids: set[int] = set()
    for am in effective_amendments:
        paired_doc_ids.add(am.amending_doc_id)
        paired_doc_ids.add(am.target_doc_id)

    missing_doc_ids = paired_doc_ids - doc_ids
    if missing_doc_ids:
        extra_clauses = (
            db.query(Clause)
            .options(joinedload(Clause.document))
            .filter(Clause.document_id.in_(missing_doc_ids))
            .all()
        )
        query_seed = " ".join(h["text"] for h in hits[:2])
        seed_tokens = tokenize_keywords(query_seed)
        by_doc: dict[int, list[tuple[int, Clause]]] = {}
        for clause in extra_clauses:
            if clause.document is None or not is_effective_as_of(clause.document.effective_date, cutoff):
                continue
            overlap = len(seed_tokens.intersection(tokenize_keywords(clause.text)))
            by_doc.setdefault(clause.document_id, []).append((overlap, clause))
        for _doc_id, candidates in by_doc.items():
            candidates.sort(key=lambda pair: pair[0], reverse=True)
            best = candidates[0][1]
            if best.id not in seen_clause_ids:
                seen_clause_ids.add(best.id)
                hits.append(
                    {
                        "chroma_id": best.chroma_id,
                        "clause_id": best.id,
                        "document_id": best.document.id,
                        "document_title": best.document.title,
                        "clause_ref": best.clause_ref,
                        "page": best.page,
                        "effective_date": best.document.effective_date,
                        "doc_status": best.document.status,
                        "text": best.text,
                        "score": 0.4,
                    }
                )

    return hits, has_amendment


vector_store = VectorStore()
