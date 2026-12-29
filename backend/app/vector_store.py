import logging
import re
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
                n_results=min(top_k, col.count()),
                include=["documents", "metadatas", "distances"],
            )
        except Exception as exc:
            logger.warning("ChromaDB query failed: %s", exc)
            return []

        ids = (results.get("ids") or [[]])[0]
        docs = (results.get("documents") or [[]])[0]
        metas = (results.get("metadatas") or [[]])[0]
        distances = (results.get("distances") or [[]])[0]

        hits: list[dict[str, Any]] = []
        for cid, text, meta, dist in zip(ids, docs, metas, distances):
            meta = meta or {}
            # Cosine distance in ChromaDB is in [0, 2]; convert to similarity score
            similarity = max(0.0, 1.0 - float(dist))
            hits.append(
                {
                    "chroma_id": cid,
                    "clause_id": int(meta.get("clause_id", 0)),
                    "document_id": int(meta.get("document_id", 0)),
                    "document_title": str(meta.get("document_title", "")),
                    "clause_ref": str(meta.get("clause_ref", "")),
                    "page": int(meta.get("page", 1)),
                    "effective_date": str(meta.get("effective_date", "")),
                    "doc_status": str(meta.get("doc_status", "active")),
                    "text": text or "",
                    "score": similarity,
                }
            )
        return hits


def tokenize_keywords(text: str) -> set[str]:
    tokens = re.findall(r"[a-zA-Z0-9]+", (text or "").lower())
    return {t for t in tokens if len(t) >= 2 and t not in _STOP_WORDS}


def keyword_search_db(db: Session, query: str, top_k: int = 6) -> list[dict[str, Any]]:
    """Keyword/DB scoring fallback when Gemini embeddings or ChromaDB index are unavailable."""
    query_tokens = tokenize_keywords(query)
    if not query_tokens:
        return []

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
        haystack = f"{doc.title} {clause.clause_ref} {clause.text}".lower()
        haystack_tokens = tokenize_keywords(haystack)
        if not haystack_tokens:
            continue

        overlap = query_tokens.intersection(haystack_tokens)
        if not overlap:
            continue

        # Weight exact token overlap ratio + slight boost for title/ref matches
        score = len(overlap) / max(len(query_tokens), 1)
        title_tokens = tokenize_keywords(f"{doc.title} {clause.clause_ref}")
        title_overlap = query_tokens.intersection(title_tokens)
        score += 0.15 * len(title_overlap)

        # Boost exact phrase matches
        for token in overlap:
            if token in haystack:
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


def expand_with_amendment_pairs(
    db: Session,
    hits: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], bool]:
    """Ensure active amending docs and their superseded target counterparts are both represented."""
    if not hits:
        return hits, False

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

    has_amendment = bool(amendments)
    if not has_amendment:
        # Also mark amended if a superseded doc appears alongside an active doc
        statuses = {h["doc_status"] for h in hits}
        return hits, ("superseded" in statuses)

    paired_doc_ids: set[int] = set()
    for am in amendments:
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
        # Pick the best matching clause from each missing paired document
        query_seed = " ".join(h["text"] for h in hits[:2])
        seed_tokens = tokenize_keywords(query_seed)
        by_doc: dict[int, list[tuple[int, Clause]]] = {}
        for clause in extra_clauses:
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
