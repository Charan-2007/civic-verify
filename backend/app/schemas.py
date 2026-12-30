from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

SupportedLang = Literal["EN", "TE", "HI", "TA", "KN"]
AnswerStatus = Literal["verified", "amended", "insufficient_evidence"]
DocStatus = Literal["active", "superseded"]
AmendmentRelation = Literal["none", "amends", "replaces", "repeals"]


class QueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    lang: SupportedLang = "EN"

    @field_validator("query")
    @classmethod
    def strip_and_require_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Query must not be empty or whitespace only.")
        return cleaned


class CitationOut(BaseModel):
    id: int
    document_title: str
    clause_ref: str
    page: int
    effective_date: str
    doc_status: DocStatus
    verbatim_quote: str


class ClaimOut(BaseModel):
    text: str
    clause_id: int
    supported: bool
    is_primary: bool = False


class QueryResponse(BaseModel):
    answer: str
    status: AnswerStatus
    action_step: str
    follow_ups: list[str]
    citations: list[CitationOut]
    cached: bool = False
    remaining_quota: int
    offline_mode: bool = False
    mode: Literal["live", "offline"] | None = None
    claims: list[ClaimOut] | None = None


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=255)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class DocumentListItem(BaseModel):
    id: int
    title: str
    effective_date: str
    status: DocStatus
    amendment_relation: AmendmentRelation
    supersedes_id: int | None = None
    clause_count: int
    is_demo: bool = False


class DocumentUploadResponse(DocumentListItem):
    filename: str
    message: str


class EvalResponse(BaseModel):
    top3_retrieval: float
    claim_faithfulness: float
    exact_quote_match: float
    total_questions: int
    updated_at: datetime


class HealthResponse(BaseModel):
    db: str
    chroma: str
    redis: str
    gemini_configured: bool
    doc_count: int | None = None
    active_doc_count: int | None = None
