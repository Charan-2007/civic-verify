import pymupdf
from fastapi.testclient import TestClient

from app.config import settings


def _make_pdf_bytes(text: str) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    data = doc.tobytes()
    doc.close()
    return data


def test_health_contract(tmp_env: TestClient):
    resp = tmp_env.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    for key in ("db", "chroma", "redis", "gemini_configured"):
        assert key in body
    assert body["db"] == "ok"
    assert isinstance(body["gemini_configured"], bool)


def test_query_contract(tmp_env: TestClient):
    resp = tmp_env.post(
        "/api/query",
        json={"query": "What is the early-bird property tax rebate in 2026?", "lang": "EN"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert isinstance(body["answer"], str)
    assert body["status"] in {"verified", "amended", "insufficient_evidence"}
    assert isinstance(body["action_step"], str)
    assert isinstance(body["follow_ups"], list)
    assert isinstance(body["citations"], list)
    assert isinstance(body["cached"], bool)
    assert isinstance(body["remaining_quota"], int)

    if body["citations"]:
        cit = body["citations"][0]
        for key in (
            "id",
            "document_title",
            "clause_ref",
            "page",
            "effective_date",
            "doc_status",
            "verbatim_quote",
        ):
            assert key in cit
        assert cit["doc_status"] in {"active", "superseded"}


def test_login_contract(tmp_env: TestClient):
    resp = tmp_env.post(
        "/api/auth/login",
        json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert isinstance(body["access_token"], str) and len(body["access_token"]) > 10
    assert body["token_type"] == "bearer"


def test_login_rejects_bad_password(tmp_env: TestClient):
    resp = tmp_env.post(
        "/api/auth/login",
        json={"email": settings.ADMIN_EMAIL, "password": "wrong-password"},
    )
    assert resp.status_code == 401


def test_admin_documents_list_contract(tmp_env: TestClient, admin_headers: dict[str, str]):
    resp = tmp_env.get("/api/admin/documents", headers=admin_headers)
    assert resp.status_code == 200
    docs = resp.json()
    assert isinstance(docs, list)
    assert len(docs) == 3
    for doc in docs:
        for key in (
            "id",
            "title",
            "effective_date",
            "status",
            "amendment_relation",
            "supersedes_id",
            "clause_count",
        ):
            assert key in doc
        assert doc["status"] in {"active", "superseded"}


def test_admin_document_upload_contract(tmp_env: TestClient, admin_headers: dict[str, str]):
    pdf_bytes = _make_pdf_bytes(
        "Section 1.1: Trade license renewal fee is Rs. 500 per annum for small retail shops."
    )
    resp = tmp_env.post(
        "/api/admin/documents",
        headers=admin_headers,
        data={
            "title": "Trade License Test Circular 2026",
            "effective_date": "2026-05-01",
            "relation_type": "none",
        },
        files={"file": ("trade_license.pdf", pdf_bytes, "application/pdf")},
    )
    assert resp.status_code == 201
    body = resp.json()
    for key in (
        "id",
        "title",
        "filename",
        "effective_date",
        "status",
        "amendment_relation",
        "supersedes_id",
        "clause_count",
        "message",
    ):
        assert key in body
    assert body["title"] == "Trade License Test Circular 2026"
    assert body["clause_count"] >= 1


def test_eval_contract(tmp_env: TestClient):
    resp = tmp_env.get("/api/eval")
    assert resp.status_code == 200
    body = resp.json()
    for key in (
        "top3_retrieval",
        "claim_faithfulness",
        "exact_quote_match",
        "total_questions",
        "updated_at",
    ):
        assert key in body
