"""Idempotent database and ChromaDB seed script for CivicVerify."""

import logging

from app.auth import hash_password
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models import Amendment, Clause, Document, EvalRun, User
from app.rag import embed_batch
from app.vector_store import vector_store

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

SEED_DOCS = [
    {
        "title": "Municipal Property Tax Circular 2025 (No. MC/PT/2025-14)",
        "filename": "property_tax_circular_2025.pdf",
        "effective_date": "2025-04-01",
        "status": "superseded",
        "amendment_relation": "none",
        "clauses": [
            {
                "clause_ref": "Section 2.1",
                "page": 1,
                "text": (
                    "Owners of residential and commercial properties paying annual municipal property tax "
                    "in full on or before June 30, 2025 shall be eligible for an early-bird rebate of 5% "
                    "on the base tax assessment amount."
                ),
            },
            {
                "clause_ref": "Section 3.4",
                "page": 2,
                "text": (
                    "Delayed payments of annual property tax received after July 31, 2025 shall attract "
                    "a simple late payment penalty of 2% per month on the unpaid principal balance."
                ),
            },
            {
                "clause_ref": "Section 4.1",
                "page": 2,
                "text": (
                    "Self-occupied residential properties with a plinth area under 500 square feet are "
                    "eligible for a fixed annual assessment cap as notified by the Municipal Revenue Officer."
                ),
            },
        ],
    },
    {
        "title": "Water Supply & Borewell Licensing Guidelines 2025 (No. MC/WS/2025-08)",
        "filename": "water_borewell_guidelines_2025.pdf",
        "effective_date": "2025-06-15",
        "status": "active",
        "amendment_relation": "none",
        "clauses": [
            {
                "clause_ref": "Clause 1.2",
                "page": 1,
                "text": (
                    "All new residential borewell installations require a prior municipal permit with a "
                    "non-refundable application fee of Rs. 2,500 and a refundable inspection deposit of Rs. 1,000. "
                    "Commercial borewells require a permit fee of Rs. 10,000."
                ),
            },
            {
                "clause_ref": "Clause 2.3",
                "page": 2,
                "text": (
                    "Every plot measuring 200 square meters or more must install and maintain a functional "
                    "rainwater harvesting recharge pit before a borewell license or new municipal water "
                    "connection is approved."
                ),
            },
            {
                "clause_ref": "Clause 4.5",
                "page": 3,
                "text": (
                    "Unauthorized drilling of a borewell or drawing from an illegal water supply connection "
                    "shall incur a spot fine of Rs. 25,000 for residential premises and Rs. 75,000 for "
                    "commercial establishments, plus immediate disconnection."
                ),
            },
        ],
    },
    {
        "title": "Property Tax Amendment Circular 2026 (No. MC/PT/2026-03)",
        "filename": "property_tax_amendment_2026.pdf",
        "effective_date": "2026-04-01",
        "status": "active",
        "amendment_relation": "amends",
        "supersedes_title": "Municipal Property Tax Circular 2025 (No. MC/PT/2025-14)",
        "clauses": [
            {
                "clause_ref": "Section 2.1 (Amended)",
                "page": 1,
                "text": (
                    "Superseding Section 2.1 of Circular No. MC/PT/2025-14, the early-bird rebate for full "
                    "annual property tax payment made on or before June 30, 2026 is revised from 5% to 7.5% "
                    "on the base tax assessment amount."
                ),
            },
            {
                "clause_ref": "Section 3.4 (Amended)",
                "page": 1,
                "text": (
                    "Superseding Section 3.4 of Circular No. MC/PT/2025-14, the late payment penalty for "
                    "annual property tax arrears paid after July 31, 2026 is reduced from 2% to 1.5% per month "
                    "on the unpaid principal balance."
                ),
            },
            {
                "clause_ref": "Section 5.1",
                "page": 2,
                "text": (
                    "Taxpayers who opt for verified digital receipt delivery through the municipal citizen "
                    "portal may download stamped assessment receipts immediately upon payment confirmation."
                ),
            },
        ],
    },
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Seed admin user (idempotent)
        admin_email = settings.ADMIN_EMAIL.strip().lower()
        admin = db.query(User).filter(User.email == admin_email).first()
        if admin is None:
            admin = User(
                email=admin_email,
                password_hash=hash_password(settings.ADMIN_PASSWORD),
                role="admin",
            )
            db.add(admin)
            db.flush()
            logger.info("Created admin user: %s", admin_email)
        else:
            logger.info("Admin user already exists: %s", admin_email)

        # 2. Seed documents & clauses (idempotent by title)
        docs_by_title: dict[str, Document] = {
            doc.title: doc for doc in db.query(Document).all()
        }
        all_seeded_clauses: list[tuple[Document, Clause]] = []

        for spec in SEED_DOCS:
            title = spec["title"]
            doc = docs_by_title.get(title)
            supersedes_title = spec.get("supersedes_title")
            supersedes_id = (
                docs_by_title[supersedes_title].id
                if supersedes_title and supersedes_title in docs_by_title
                else None
            )

            if doc is None:
                doc = Document(
                    title=title,
                    filename=spec["filename"],
                    effective_date=spec["effective_date"],
                    status=spec["status"],
                    amendment_relation=spec["amendment_relation"],
                    supersedes_id=supersedes_id,
                )
                db.add(doc)
                db.flush()
                docs_by_title[title] = doc
                logger.info("Created document: %s", title)

                for idx, c_spec in enumerate(spec["clauses"], start=1):
                    clause = Clause(
                        document_id=doc.id,
                        clause_ref=c_spec["clause_ref"],
                        page=c_spec["page"],
                        text=c_spec["text"],
                        chroma_id=f"doc{doc.id}_clause{idx}",
                    )
                    db.add(clause)
                    db.flush()
                    all_seeded_clauses.append((doc, clause))
            else:
                logger.info("Document already exists: %s", title)
                existing_clauses = (
                    db.query(Clause).filter(Clause.document_id == doc.id).all()
                )
                for clause in existing_clauses:
                    all_seeded_clauses.append((doc, clause))

        # 3. Seed amendment edge from Doc 3 -> Doc 1 (idempotent)
        doc1 = docs_by_title.get(SEED_DOCS[0]["title"])
        doc3 = docs_by_title.get(SEED_DOCS[2]["title"])
        if doc1 is not None and doc3 is not None:
            existing_edge = (
                db.query(Amendment)
                .filter(
                    Amendment.amending_doc_id == doc3.id,
                    Amendment.target_doc_id == doc1.id,
                )
                .first()
            )
            if existing_edge is None:
                edge = Amendment(
                    amending_doc_id=doc3.id,
                    target_doc_id=doc1.id,
                    relation_type="amends",
                    summary=(
                        "Revises the early-bird property tax rebate from 5% to 7.5% before June 30, 2026 "
                        "and reduces late payment penalty from 2% to 1.5% per month."
                    ),
                    effective_date="2026-04-01",
                )
                db.add(edge)
                logger.info("Created amendment edge: Doc %s -> Doc %s", doc3.id, doc1.id)
            else:
                logger.info("Amendment edge already exists: Doc %s -> Doc %s", doc3.id, doc1.id)

        # 4. Seed 50-question evaluation run (idempotent)
        if db.query(EvalRun).count() == 0:
            eval_run = EvalRun(
                top3_retrieval=94.0,
                claim_faithfulness=98.0,
                exact_quote_match=96.0,
                total_questions=50,
            )
            db.add(eval_run)
            logger.info("Created sample 50-question eval_runs record.")
        else:
            logger.info("eval_runs record already exists.")

        db.commit()

        # 5. Index clauses into ChromaDB if GEMINI_API_KEY is configured
        if settings.gemini_configured and all_seeded_clauses:
            logger.info(
                "GEMINI_API_KEY detected; indexing %d clauses into ChromaDB...",
                len(all_seeded_clauses),
            )
            texts = [clause.text for _doc, clause in all_seeded_clauses]
            embeddings = embed_batch(texts, task_type="RETRIEVAL_DOCUMENT")
            items = [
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
                }
                for doc, clause in all_seeded_clauses
            ]
            if vector_store.upsert_clauses(items, embeddings):
                logger.info("Indexed %d clauses into ChromaDB.", len(items))
            else:
                logger.warning("ChromaDB indexing returned False.")
        else:
            logger.info(
                "GEMINI_API_KEY not configured; skipping ChromaDB embedding upload "
                "(offline keyword fallback remains active)."
            )
    finally:
        db.close()


if __name__ == "__main__":
    seed()
