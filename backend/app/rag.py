import logging
import re
from typing import Any, Literal

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config import settings
from app.schemas import CitationOut, QueryResponse, SupportedLang
from app.vector_store import (
    expand_with_amendment_pairs,
    keyword_search_db,
    l2_normalize,
    vector_store,
)

logger = logging.getLogger(__name__)

_LANG_NAMES: dict[str, str] = {
    "EN": "English",
    "TE": "Telugu",
    "HI": "Hindi",
    "TA": "Tamil",
    "KN": "Kannada",
}

_OFFLINE_REFUSALS: dict[str, tuple[str, str, list[str]]] = {
    "EN": (
        "Insufficient evidence in the indexed municipal circulars to answer this question.",
        "Rephrase your question around property tax rebates/penalties or water supply & borewell licensing, or contact your local municipal ward office.",
        [
            "What is the early-bird property tax rebate in 2026?",
            "What is the late payment penalty for property tax?",
            "What are the borewell licensing fees and rainwater harvesting rules?",
        ],
    ),
    "TE": (
        "ఈ ప్రశ్నకు సమాధానం ఇవ్వడానికి సూచిక చేసిన మునిసిపల్ సర్క్యులర్లలో తగిన ఆధారాలు లేవు.",
        "ప్రాపర్టీ టాక్స్ రాయితీలు/జరిమానాలు లేదా నీటి సరఫరా మరియు బోర్‌వెల్ లైసెన్సింగ్ గురించి అడగండి లేదా మీ స్థానిక మునిసిపల్ వార్డ్ కార్యాలయాన్ని సంప్రదించండి.",
        [
            "What is the early-bird property tax rebate in 2026?",
            "What are the borewell licensing fees and rainwater harvesting rules?",
        ],
    ),
    "HI": (
        "इस प्रश्न का उत्तर देने के लिए अनुक्रमित नगरपालिका परिपत्रों में पर्याप्त साक्ष्य नहीं हैं।",
        "कृपया संपत्ति कर छूट/जुर्माना या जल आपूर्ति और बोरवेल लाइसेंसिंग के बारे में पूछें, या अपने स्थानीय नगरपालिका वार्ड कार्यालय से संपर्क करें।",
        [
            "What is the early-bird property tax rebate in 2026?",
            "What are the borewell licensing fees and rainwater harvesting rules?",
        ],
    ),
    "TA": (
        "இந்த கேள்விக்கு பதிலளிக்க அட்டவணைப்படுத்தப்பட்ட நகராட்சி சுற்றறிக்கைகளில் போதுமான ஆதாரங்கள் இல்லை.",
        "சொத்து வரி தள்ளுபடி/அபராதம் அல்லது குடிநீர் மற்றும் ஆழ்துளை கிணறு உரிமம் குறித்து கேட்கவும், அல்லது உள்ளூர் நகராட்சி வார்டு அலுவலகத்தை தொடர்பு கொள்ளவும்.",
        [
            "What is the early-bird property tax rebate in 2026?",
            "What are the borewell licensing fees and rainwater harvesting rules?",
        ],
    ),
    "KN": (
        "ಈ ಪ್ರಶ್ನೆಗೆ ಉತ್ತರಿಸಲು ಸೂಚ್ಯಂಕ ಮಾಡಲಾದ ಪುರಸಭೆಯ ಸುತ್ತೋಲೆಗಳಲ್ಲಿ ಸಾಕಷ್ಟು ಪುರಾವೆಗಳಿಲ್ಲ.",
        "ಆಸ್ತಿ ತೆರಿಗೆ ರಿಯಾಯಿತಿ/ದಂಡ ಅಥವಾ ನೀರು ಸರಬರಾಜು ಮತ್ತು ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ ಬಗ್ಗೆ ಕೇಳಿ, ಅಥವಾ ನಿಮ್ಮ ಸ್ಥಳೀಯ ವಾರ್ಡ್ ಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
        [
            "What is the early-bird property tax rebate in 2026?",
            "What are the borewell licensing fees and rainwater harvesting rules?",
        ],
    ),
}


class RAGCitationSchema(BaseModel):
    clause_id: int = Field(..., description="The exact numeric clause_id from the retrieved context.")
    verbatim_quote: str = Field(
        ...,
        description="An EXACT word-for-word substring copied verbatim from that clause's text. Do NOT translate or paraphrase.",
    )


class RAGAnswerSchema(BaseModel):
    answer: str = Field(..., description="Clear, citizen-friendly answer written in the requested language.")
    status: Literal["verified", "amended", "insufficient_evidence"]
    action_step: str = Field(..., description="One concrete next step the citizen should take, in the requested language.")
    follow_ups: list[str] = Field(default_factory=list, description="Up to 3 short follow-up questions in the requested language.")
    citations: list[RAGCitationSchema] = Field(default_factory=list)


def _get_genai_client() -> Any:
    from google import genai

    return genai.Client(api_key=settings.GEMINI_API_KEY)


def embed_text(text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> list[float]:
    """Generate a 768-dim L2-normalized embedding using gemini-embedding-001."""
    from google.genai import types

    client = _get_genai_client()
    response = client.models.embed_content(
        model=settings.GEMINI_EMBED_MODEL,
        contents=text,
        config=types.EmbedContentConfig(
            task_type=task_type,
            output_dimensionality=768,
        ),
    )
    values = response.embeddings[0].values
    return l2_normalize(values)


def embed_batch(texts: list[str], task_type: str = "RETRIEVAL_DOCUMENT") -> list[list[float]]:
    """Embed a batch of texts into 768-dim L2-normalized vectors."""
    if not texts:
        return []
    return [embed_text(t, task_type=task_type) for t in texts]


def _pick_verbatim_sentence(clause_text: str, query: str) -> str:
    """Pick the most relevant exact sentence substring from clause_text."""
    text = clause_text.strip()
    sentences = [
        s.strip()
        for s in re.split(
            r"(?<!\bRs\.)(?<!\bNo\.)(?<!\bSec\.)(?<!\bsq\.)(?<!\bft\.)(?<!\bDr\.)(?<!\bMr\.)(?<!\bMs\.)(?<!\betc\.)(?<=[.!?])\s+(?=[A-Z0-9])",
            text,
        )
        if s.strip()
    ]
    if not sentences:
        return text
    if len(sentences) == 1:
        return sentences[0]

    q_words = {w for w in re.findall(r"[a-zA-Z0-9]+", query.lower()) if len(w) >= 2}
    best_sentence = sentences[0]
    best_overlap = -1
    for sentence in sentences:
        s_words = set(re.findall(r"[a-zA-Z0-9]+", sentence.lower()))
        overlap = len(q_words.intersection(s_words))
        if overlap > best_overlap:
            best_overlap = overlap
            best_sentence = sentence
    return best_sentence


def _verify_quote_in_clause(quote: str, clause_text: str) -> bool:
    """Verify verbatim quote exists as an exact substring (whitespace-normalized) in clause text."""
    q = (quote or "").strip()
    c = (clause_text or "").strip()
    if not q or len(q) < 10:
        return False
    if q in c:
        return True
    # Allow minor line-break/multi-space normalization only
    q_norm = re.sub(r"\s+", " ", q)
    c_norm = re.sub(r"\s+", " ", c)
    return q_norm in c_norm


def _build_insufficient_response(lang: SupportedLang) -> QueryResponse:
    answer, action_step, follow_ups = _OFFLINE_REFUSALS.get(lang, _OFFLINE_REFUSALS["EN"])
    return QueryResponse(
        answer=answer,
        status="insufficient_evidence",
        action_step=action_step,
        follow_ups=follow_ups,
        citations=[],
        cached=False,
        remaining_quota=0,
    )


def _offline_deterministic_answer(
    query: str,
    lang: SupportedLang,
    hits: list[dict[str, Any]],
    has_amendment: bool,
) -> QueryResponse:
    """Deterministic fallback answer using exact DB clauses when GEMINI_API_KEY is unset."""
    if not hits:
        return _build_insufficient_response(lang)

    top_score = hits[0].get("score", 0.0)
    if top_score < 0.25:
        return _build_insufficient_response(lang)

    # Keep relevant hits plus paired amendment/superseded docs
    selected = [h for h in hits if h.get("score", 0.0) >= 0.25]
    if not selected:
        return _build_insufficient_response(lang)

    # Prioritize active documents first, then superseded documents
    selected.sort(key=lambda h: (0 if h["doc_status"] == "active" else 1, -h.get("score", 0.0)))
    selected = selected[:4]

    active_hits = [h for h in selected if h["doc_status"] == "active"]
    superseded_hits = [h for h in selected if h["doc_status"] == "superseded"]

    citations: list[CitationOut] = []
    for h in selected:
        quote = _pick_verbatim_sentence(h["text"], query)
        citations.append(
            CitationOut(
                id=h["clause_id"],
                document_title=h["document_title"],
                clause_ref=h["clause_ref"],
                page=h["page"],
                effective_date=h["effective_date"],
                doc_status="active" if h["doc_status"] == "active" else "superseded",
                verbatim_quote=quote,
            )
        )

    is_amended = has_amendment or bool(active_hits and superseded_hits)
    status: Literal["verified", "amended"] = "amended" if is_amended else "verified"

    primary = active_hits[0] if active_hits else selected[0]
    primary_quote = _pick_verbatim_sentence(primary["text"], query)

    if is_amended and superseded_hits:
        old_doc = superseded_hits[0]
        answer = (
            f"Note: This rule was amended. Under the currently active circular "
            f"\"{primary['document_title']}\" (effective {primary['effective_date']}, "
            f"{primary['clause_ref']}), {primary_quote} "
            f"This updates the superseded circular \"{old_doc['document_title']}\" "
            f"(effective {old_doc['effective_date']})."
        )
    else:
        answer = (
            f"According to \"{primary['document_title']}\" (effective {primary['effective_date']}, "
            f"{primary['clause_ref']}): {primary_quote}"
        )

    if lang != "EN":
        lang_name = _LANG_NAMES.get(lang, lang)
        answer = (
            f"[{lang_name} offline mode — configure GEMINI_API_KEY for full {lang_name} synthesis] "
            f"{answer}"
        )

    if "tax" in query.lower() or "rebate" in query.lower() or "penalty" in query.lower():
        action_step = "Verify your assessment ID on the municipal property tax portal and pay before June 30, 2026 to claim the 7.5% early-bird rebate."
        follow_ups = [
            "What is the revised late payment penalty for property tax in 2026?",
            "How did the 2026 circular change the 2025 property tax rebate?",
            "Are borewell permits required for residential buildings?",
        ]
    elif "borewell" in query.lower() or "water" in query.lower() or "rainwater" in query.lower():
        action_step = "Submit a borewell licensing application with your site plan and rainwater harvesting compliance certificate at the municipal water office."
        follow_ups = [
            "What is the penalty for an illegal water or borewell connection?",
            "Is rainwater harvesting mandatory for plots over 200 sq.m.?",
            "What is the early-bird property tax rebate in 2026?",
        ]
    else:
        action_step = "Refer to the cited circular clause and contact your local municipal ward office for formal clarification."
        follow_ups = [
            "What is the early-bird property tax rebate in 2026?",
            "What are the borewell licensing fees and rainwater harvesting rules?",
        ]

    return QueryResponse(
        answer=answer,
        status=status,
        action_step=action_step,
        follow_ups=follow_ups,
        citations=citations,
        cached=False,
        remaining_quota=0,
    )


def _retrieve_clauses(db: Session, query: str) -> tuple[list[dict[str, Any]], bool]:
    hits: list[dict[str, Any]] = []

    if settings.gemini_configured:
        try:
            q_vec = embed_text(query, task_type="RETRIEVAL_QUERY")
            hits = vector_store.query_by_embedding(q_vec, top_k=6)
        except Exception as exc:
            logger.warning("Gemini embedding retrieval failed, falling back to DB keyword search: %s", exc)
            hits = []

    # Fallback to keyword/DB search if Chroma is empty or embeddings were unavailable
    if not hits:
        hits = keyword_search_db(db, query, top_k=6)

    hits, has_amendment = expand_with_amendment_pairs(db, hits)
    return hits, has_amendment


def run_rag_query(db: Session, query: str, lang: SupportedLang = "EN") -> QueryResponse:
    """Run retrieval-augmented generation with strict verbatim citation verification."""
    hits, has_amendment = _retrieve_clauses(db, query)

    if not hits:
        return _build_insufficient_response(lang)

    if not settings.gemini_configured:
        return _offline_deterministic_answer(query, lang, hits, has_amendment)

    clause_map: dict[int, dict[str, Any]] = {h["clause_id"]: h for h in hits}
    lang_name = _LANG_NAMES.get(lang, "English")

    context_blocks: list[str] = []
    for h in hits:
        context_blocks.append(
            f"[clause_id={h['clause_id']}]\n"
            f"Document: {h['document_title']}\n"
            f"Status: {h['doc_status']}\n"
            f"Effective Date: {h['effective_date']}\n"
            f"Clause Ref: {h['clause_ref']} (Page {h['page']})\n"
            f"Text: {h['text']}"
        )
    context_text = "\n\n---\n\n".join(context_blocks)

    system_prompt = (
        "You are CivicVerify, a grounded municipal circular verification assistant. "
        "Follow these strict rules:\n"
        "1. Answer ONLY using facts explicitly stated in the provided clause excerpts.\n"
        f"2. Write `answer`, `action_step`, and `follow_ups` in {lang_name} ({lang}).\n"
        "3. Every citation MUST include a `verbatim_quote` copied EXACTLY word-for-word "
        "from the corresponding clause's `Text` (keep the quote in the original English PDF wording; do NOT translate or paraphrase it).\n"
        "4. If an active amending circular supersedes or updates an older circular relevant to the question, "
        "set `status` to \"amended\", explain the current active rule clearly, and cite BOTH the active clause and the superseded clause.\n"
        "5. If the provided clauses do NOT contain enough evidence to answer the user's question "
        "(e.g., unrelated questions about weather, flights, sports, or topics not in the circulars), "
        "set `status` to \"insufficient_evidence\", return an empty `citations` list, give a helpful refusal "
        f"in {lang_name}, and suggest a practical `action_step`.\n"
        "6. Otherwise, set `status` to \"verified\"."
    )

    user_prompt = (
        f"User question (requested language: {lang_name} / {lang}):\n{query}\n\n"
        f"Retrieved municipal circular clauses:\n\n{context_text}"
    )

    try:
        from google.genai import types

        client = _get_genai_client()
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                thinking_config=types.ThinkingConfig(thinking_level="MINIMAL"),
                response_mime_type="application/json",
                response_schema=RAGAnswerSchema,
            ),
        )
        parsed = RAGAnswerSchema.model_validate_json(response.text)
    except Exception as exc:
        logger.warning("Gemini generation failed, using deterministic offline fallback: %s", exc)
        return _offline_deterministic_answer(query, lang, hits, has_amendment)

    if parsed.status == "insufficient_evidence":
        return QueryResponse(
            answer=parsed.answer,
            status="insufficient_evidence",
            action_step=parsed.action_step,
            follow_ups=parsed.follow_ups[:3],
            citations=[],
            cached=False,
            remaining_quota=0,
        )

    # Strictly verify every verbatim quote exists as an exact substring in its retrieved clause
    verified_citations: list[CitationOut] = []
    seen_ids: set[int] = set()
    for cit in parsed.citations:
        source = clause_map.get(cit.clause_id)
        if source is None or cit.clause_id in seen_ids:
            continue
        if not _verify_quote_in_clause(cit.verbatim_quote, source["text"]):
            logger.warning(
                "Dropped unverified verbatim quote for clause_id=%s", cit.clause_id
            )
            continue
        seen_ids.add(cit.clause_id)
        verified_citations.append(
            CitationOut(
                id=source["clause_id"],
                document_title=source["document_title"],
                clause_ref=source["clause_ref"],
                page=source["page"],
                effective_date=source["effective_date"],
                doc_status="active" if source["doc_status"] == "active" else "superseded",
                verbatim_quote=cit.verbatim_quote.strip(),
            )
        )

    if not verified_citations:
        return _build_insufficient_response(lang)

    statuses = {c.doc_status for c in verified_citations}
    final_status = parsed.status
    if has_amendment or ("active" in statuses and "superseded" in statuses):
        final_status = "amended"

    return QueryResponse(
        answer=parsed.answer,
        status=final_status,
        action_step=parsed.action_step,
        follow_ups=parsed.follow_ups[:3],
        citations=verified_citations,
        cached=False,
        remaining_quota=0,
    )
