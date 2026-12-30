import os
import tempfile
from pathlib import Path
from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

# Ensure tests never hit live Gemini or the real DB/Chroma directory
os.environ["GEMINI_API_KEY"] = ""
os.environ["REDIS_URL"] = ""

from app.auth import hash_password
from app.cache import query_cache
from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.models import Amendment, Clause, Document, EvalRun, User
from seed import SEED_DOCS


@pytest.fixture()
def tmp_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_civicverify.db"
    chroma_dir = tmp_path / "test_chroma"
    chroma_dir.mkdir(parents=True, exist_ok=True)

    monkeypatch.setattr(settings, "DATABASE_URL", f"sqlite:///{db_file}")
    monkeypatch.setattr(settings, "CHROMA_DIR", str(chroma_dir))
    monkeypatch.setattr(settings, "GEMINI_API_KEY", None)
    monkeypatch.setattr(settings, "REDIS_URL", None)

    query_cache.clear_memory()

    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
        future=True,
    )
    Base.metadata.create_all(bind=engine)

    # Seed minimal isolated dataset
    db = TestingSessionLocal()
    try:
        admin = User(
            email=settings.ADMIN_EMAIL.strip().lower(),
            password_hash=hash_password(settings.ADMIN_PASSWORD),
            role="admin",
        )
        db.add(admin)
        db.flush()

        docs_by_title: dict[str, Document] = {}
        for spec in SEED_DOCS:
            supersedes_title = spec.get("supersedes_title")
            supersedes_id = (
                docs_by_title[supersedes_title].id
                if supersedes_title and supersedes_title in docs_by_title
                else None
            )
            doc = Document(
                title=spec["title"],
                filename=spec["filename"],
                effective_date=spec["effective_date"],
                status=spec["status"],
                amendment_relation=spec["amendment_relation"],
                supersedes_id=supersedes_id,
            )
            db.add(doc)
            db.flush()
            docs_by_title[doc.title] = doc
            for idx, c_spec in enumerate(spec["clauses"], start=1):
                db.add(
                    Clause(
                        document_id=doc.id,
                        clause_ref=c_spec["clause_ref"],
                        page=c_spec["page"],
                        text=c_spec["text"],
                        chroma_id=f"test_doc{doc.id}_clause{idx}",
                    )
                )
        db.flush()

        doc1 = docs_by_title[SEED_DOCS[0]["title"]]
        doc3 = docs_by_title[SEED_DOCS[2]["title"]]
        db.add(
            Amendment(
                amending_doc_id=doc3.id,
                target_doc_id=doc1.id,
                relation_type="amends",
                summary="Revises early-bird rebate from 5% to 7.5%.",
                effective_date="2026-04-01",
            )
        )
        db.add(
            EvalRun(
                top3_retrieval=94.0,
                claim_faithfulness=98.0,
                exact_quote_match=96.0,
                total_questions=50,
            )
        )
        db.commit()
    finally:
        db.close()

    def override_get_db() -> Generator[Session, None, None]:
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        query_cache.clear_memory()
        engine.dispose()


@pytest.fixture()
def admin_headers(tmp_env: TestClient) -> dict[str, str]:
    resp = tmp_env.post(
        "/api/auth/login",
        json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD},
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
