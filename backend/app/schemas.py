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


class ActionRoadmapOut(BaseModel):
    office_to_consult: str
    documents_needed: list[str] = Field(default_factory=list)
    estimated_cost: str
    steps: list[str] = Field(default_factory=list)


class QueryResponse(BaseModel):
    answer: str
    status: AnswerStatus
    action_step: str
    action_roadmap: ActionRoadmapOut | None = None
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


class EvalCaseOut(BaseModel):
    id: str
    category: str
    lang: str
    question: str
    expected_status: str
    actual_status: str
    quote_verified: bool
    passed: bool
    note: str = ""


class EvalResponse(BaseModel):
    measured: bool = False
    top3_retrieval: float | None = None
    claim_faithfulness: float | None = None
    exact_quote_match: float | None = None
    correct_refusals: float | None = None
    total_questions: int = 0
    passed_count: int | None = None
    model: str | None = None
    mode: str | None = None
    updated_at: datetime | None = None
    results: list[EvalCaseOut] | None = None


class HealthResponse(BaseModel):
    db: str
    chroma: str
    redis: str
    gemini_configured: bool
    doc_count: int | None = None
    active_doc_count: int | None = None


class QuotaResponse(BaseModel):
    limit: int
    used: int
    remaining: int
    reset_at: str
