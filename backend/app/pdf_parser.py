import io
import logging
import re
from typing import Any

logger = logging.getLogger(__name__)

_HEADER_PATTERN = re.compile(
    r"^\s*((?:Section|Clause|Rule|Paragraph|Article|Schedule)\s+[0-9]+(?:\.[0-9]+)*(?:[a-zA-Z])?(?:\s*[-:]\s*[A-Za-z0-9 ,&/()]{1,60})?)\s*$",
    re.IGNORECASE,
)


def _extract_pages_pymupdf(pdf_bytes: bytes) -> list[tuple[int, str]]:
    import fitz  # pymupdf

    pages: list[tuple[int, str]] = []
    with fitz.open(stream=pdf_bytes, filetype="pdf") as doc:
        for idx, page in enumerate(doc, start=1):
            text = page.get_text("text") or ""
            pages.append((idx, text))
    return pages


def _extract_pages_pypdf(pdf_bytes: bytes) -> list[tuple[int, str]]:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(pdf_bytes))
    pages: list[tuple[int, str]] = []
    for idx, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        pages.append((idx, text))
    return pages


def _normalize_whitespace(text: str) -> str:
    return re.sub(r"[ \t]+", " ", text).strip()


def _split_page_into_clauses(page_num: int, page_text: str) -> list[dict[str, Any]]:
    raw_lines = [line.rstrip() for line in page_text.splitlines()]
    clauses: list[dict[str, Any]] = []

    current_ref: str | None = None
    current_lines: list[str] = []
    para_index = 1

    def flush_current() -> None:
        nonlocal current_ref, current_lines, para_index
        body = _normalize_whitespace(" ".join(line.strip() for line in current_lines if line.strip()))
        if len(body) >= 25:
            ref = current_ref or f"Page {page_num} Para {para_index}"
            clauses.append(
                {
                    "clause_ref": ref[:120],
                    "page": page_num,
                    "text": body,
                }
            )
            para_index += 1
        current_lines = []

    for line in raw_lines:
        stripped = line.strip()
        if not stripped:
            if current_lines:
                # If we haven't seen an explicit section header, blank line ends paragraph.
                if current_ref is None:
                    flush_current()
                else:
                    current_lines.append("")
            continue

        # Check standalone header line (e.g., "Section 4.2" or "Clause 3.1: Early-Bird Rebate")
        match = _HEADER_PATTERN.match(stripped)
        if match:
            flush_current()
            current_ref = _normalize_whitespace(match.group(1))
            continue

        # Check inline header prefix (e.g., "Section 4.2: Early rebate shall be 7.5%...")
        inline_match = re.match(
            r"^((?:Section|Clause|Rule|Paragraph|Article)\s+[0-9]+(?:\.[0-9]+)*(?:[a-zA-Z])?)\s*[:.\-]\s+(.+)$",
            stripped,
            re.IGNORECASE,
        )
        if inline_match:
            flush_current()
            current_ref = _normalize_whitespace(inline_match.group(1))
            current_lines.append(inline_match.group(2))
            continue

        current_lines.append(stripped)

    flush_current()

    # If a single page had text too long inside one clause, split into readable chunks
    final_clauses: list[dict[str, Any]] = []
    max_chunk = 1400
    for item in clauses:
        text = item["text"]
        if len(text) <= max_chunk:
            final_clauses.append(item)
            continue

        sentences = re.split(r"(?<=[.!?])\s+", text)
        chunk = ""
        part = 1
        for sentence in sentences:
            if chunk and len(chunk) + len(sentence) + 1 > max_chunk:
                final_clauses.append(
                    {
                        "clause_ref": f"{item['clause_ref']} (Part {part})"[:120],
                        "page": item["page"],
                        "text": chunk.strip(),
                    }
                )
                chunk = sentence
                part += 1
            else:
                chunk = f"{chunk} {sentence}".strip()
        if chunk.strip():
            final_clauses.append(
                {
                    "clause_ref": f"{item['clause_ref']} (Part {part})"[:120],
                    "page": item["page"],
                    "text": chunk.strip(),
                }
            )

    return final_clauses


def extract_clauses_from_pdf(pdf_bytes: bytes) -> list[dict[str, Any]]:
    """Extract page-indexed clauses from PDF bytes using PyMuPDF with pypdf fallback."""
    pages: list[tuple[int, str]] = []
    try:
        pages = _extract_pages_pymupdf(pdf_bytes)
    except Exception as exc:
        logger.warning("PyMuPDF extraction failed, trying pypdf fallback: %s", exc)
        pages = _extract_pages_pypdf(pdf_bytes)

    all_clauses: list[dict[str, Any]] = []
    for page_num, text in pages:
        if not text or not text.strip():
            continue
        all_clauses.extend(_split_page_into_clauses(page_num, text))

    return all_clauses
