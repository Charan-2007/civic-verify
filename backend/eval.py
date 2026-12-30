"""Real 50-question evaluation runner for CivicVerify.

Runs backend/eval_questions.json against the actual retrieval + claim/quote verification
pipeline and saves full per-question results and aggregate metrics to backend/eval_results.json.
Never hardcodes or tunes scores.
"""

import argparse
import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models import Clause, EvalRun
from app.rag import (
    RAGClaimSchema,
    _verify_quote_in_clause,
    run_rag_query,
    verify_claims,
)

BASE_DIR = Path(__file__).resolve().parent
QUESTIONS_PATH = BASE_DIR / "eval_questions.json"
RESULTS_PATH = BASE_DIR / "eval_results.json"


def run_evaluation(
    questions_path: Path = QUESTIONS_PATH,
    results_path: Path = RESULTS_PATH,
) -> dict[str, Any]:
    Base.metadata.create_all(bind=engine)
    questions = json.loads(questions_path.read_text(encoding="utf-8"))

    db = SessionLocal()
    try:
        all_clauses = db.query(Clause).all()
        clause_map = {
            c.id: {
                "clause_id": c.id,
                "document_id": c.document_id,
                "document_title": c.document.title if c.document else "",
                "clause_ref": c.clause_ref,
                "page": c.page,
                "effective_date": c.document.effective_date if c.document else "",
                "doc_status": c.document.status if c.document else "active",
                "text": c.text,
            }
            for c in all_clauses
        }

        model_name = settings.GEMINI_MODEL if settings.gemini_configured else "offline-deterministic"

        results: list[dict[str, Any]] = []
        offline_fallback_count = 0

        ret_total = 0
        ret_hits = 0
        quote_total = 0
        quote_hits = 0
        claim_total = 0
        claim_hits = 0
        refusal_total = 0
        refusal_hits = 0

        for item in questions:
            cid = item["id"]
            category = item["category"]
            lang = item.get("lang", "EN")

            if category == "fake_citation":
                claim_total += 1
                quote_total += 1
                # Test claim+quote verification against EVERY clause in the corpus:
                # a fake/mismatched citation MUST be rejected across all clauses.
                any_accepted = False
                for cl_id in clause_map:
                    fake_claim = RAGClaimSchema(
                        text=item["claim"],
                        clause_id=cl_id,
                        verbatim_quote=item["fake_quote"],
                        is_primary=True,
                    )
                    _res, cits, primary_failed = verify_claims([fake_claim], clause_map)
                    if not primary_failed and cits:
                        any_accepted = True
                        break
                passed = not any_accepted
                if passed:
                    claim_hits += 1
                    quote_hits += 1
                results.append(
                    {
                        "id": cid,
                        "category": category,
                        "lang": lang,
                        "question": item["claim"],
                        "expected_status": "rejected",
                        "actual_status": "rejected" if passed else "accepted_fake",
                        "quote_verified": passed,
                        "offline_mode": False,
                        "passed": passed,
                        "note": "Rejected fake/mismatched quote" if passed else "Fake quote passed!",
                    }
                )
                continue

            q_text = item["question"]
            expected_status = item["expected_status"]
            expected_doc = (item.get("expected_doc_contains") or "").lower()

            resp = run_rag_query(db, q_text, lang)
            actual_status = resp.status
            used_offline = bool(resp.offline_mode)
            if settings.gemini_configured and used_offline:
                offline_fallback_count += 1

            # Check quote exactness on all returned citations
            all_quotes_exact = True
            for cit in resp.citations:
                src = clause_map.get(cit.id)
                if src is None or not _verify_quote_in_clause(cit.verbatim_quote, src["text"]):
                    all_quotes_exact = False
                    break

            if category == "no_evidence":
                refusal_total += 1
                passed = actual_status == "insufficient_evidence"
                if passed:
                    refusal_hits += 1
                note = "Refused safely" if passed else f"Unexpectedly returned {actual_status}"
            else:
                ret_total += 1
                top_docs = " ".join(c.document_title for c in resp.citations[:3]).lower()
                doc_found = bool(expected_doc and expected_doc in top_docs)
                if doc_found:
                    ret_hits += 1

                if resp.citations:
                    quote_total += 1
                    if all_quotes_exact:
                        quote_hits += 1

                if resp.claims:
                    claim_total += 1
                    if all(c.supported for c in resp.claims):
                        claim_hits += 1

                passed = actual_status == expected_status and doc_found and all_quotes_exact
                if passed:
                    note = f"Matched {resp.citations[0].clause_ref}" if resp.citations else "OK"
                elif not doc_found:
                    note = "Expected source circular not retrieved in top 3"
                elif actual_status != expected_status:
                    note = f"Expected {expected_status}, got {actual_status}"
                else:
                    note = "Quote check failed"

            if settings.gemini_configured and used_offline:
                note = f"{note} (offline fallback)"

            results.append(
                {
                    "id": cid,
                    "category": category,
                    "lang": lang,
                    "question": q_text,
                    "expected_status": expected_status,
                    "actual_status": actual_status,
                    "quote_verified": all_quotes_exact if resp.citations else (category == "no_evidence"),
                    "offline_mode": used_offline,
                    "passed": passed,
                    "note": note,
                }
            )

        def pct(num: int, den: int) -> float:
            return round((num / den) * 100.0, 1) if den > 0 else 0.0

        if not settings.gemini_configured:
            effective_mode = "offline"
        elif offline_fallback_count > 0:
            effective_mode = "mixed"
        else:
            effective_mode = "live"

        summary = {
            "measured": True,
            "top3_retrieval": pct(ret_hits, ret_total),
            "claim_faithfulness": pct(claim_hits, claim_total),
            "exact_quote_match": pct(quote_hits, quote_total),
            "correct_refusals": pct(refusal_hits, refusal_total),
            "total_questions": len(results),
            "passed_count": sum(1 for r in results if r["passed"]),
            "offline_fallback_count": offline_fallback_count,
            "model": model_name,
            "mode": effective_mode,
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "results": results,
        }

        results_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")

        # Update DB EvalRun with real summary
        db.add(
            EvalRun(
                top3_retrieval=summary["top3_retrieval"],
                claim_faithfulness=summary["claim_faithfulness"],
                exact_quote_match=summary["exact_quote_match"],
                total_questions=summary["total_questions"],
            )
        )
        db.commit()
        return summary
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run CivicVerify 50-question evaluation.")
    parser.add_argument(
        "--clean-corpus",
        action="store_true",
        help="Run against a fresh isolated 3-circular seeded DB + ChromaDB without modifying local demo data.",
    )
    args = parser.parse_args()

    if args.clean_corpus:
        import subprocess
        import sys

        # Export precomputed embeddings for seeded Docs 1-3 from main chroma_data if available
        # so we don't make redundant embedding calls or fail on transient disconnects.
        precomputed: dict[str, dict[str, Any]] = {}
        try:
            from app.vector_store import _get_collection

            col = _get_collection()
            existing = col.get(include=["embeddings", "documents", "metadatas"])
            for cid, emb, doc, meta in zip(
                existing.get("ids") or [],
                existing.get("embeddings") or [],
                existing.get("documents") or [],
                existing.get("metadatas") or [],
            ):
                if meta and meta.get("document_id") in (1, 2, 3):
                    precomputed[cid] = {
                        "embedding": [float(x) for x in emb] if emb is not None else [],
                        "document": doc,
                        "metadata": meta,
                    }
        except Exception:
            precomputed = {}

        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_db = Path(tmpdir) / "eval_clean.db"
            tmp_chroma = Path(tmpdir) / "eval_chroma"
            env = os.environ.copy()
            env["DATABASE_URL"] = f"sqlite:///{tmp_db.as_posix()}"
            env["CHROMA_DIR"] = str(tmp_chroma)

            if len(precomputed) == 9:
                # Seed SQL rows without calling Gemini embed_batch, then copy exact vectors
                no_key_env = env.copy()
                no_key_env["GEMINI_API_KEY"] = ""
                subprocess.run([sys.executable, str(BASE_DIR / "seed.py")], env=no_key_env, check=True)
                copy_script = (
                    "import json, sys; "
                    "from pathlib import Path; "
                    "from app.vector_store import _get_collection; "
                    "data = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8')); "
                    "col = _get_collection(); "
                    "ids = list(data.keys()); "
                    "col.upsert(ids=ids, embeddings=[data[i]['embedding'] for i in ids], "
                    "documents=[data[i]['document'] for i in ids], "
                    "metadatas=[data[i]['metadata'] for i in ids]); "
                    "print(f'Copied {len(ids)} precomputed vectors into temp ChromaDB')"
                )
                vec_file = Path(tmpdir) / "vectors.json"
                vec_file.write_text(json.dumps(precomputed), encoding="utf-8")
                subprocess.run([sys.executable, "-c", copy_script, str(vec_file)], env=env, check=True)
            else:
                subprocess.run([sys.executable, str(BASE_DIR / "seed.py")], env=env, check=True)

            # Run evaluation inside a fresh subprocess so SQLAlchemy/ChromaDB bind to temp paths
            subprocess.run([sys.executable, str(BASE_DIR / "eval.py")], env=env, check=True)

        # Mirror the freshly written eval_results.json summary into the main DB EvalRun table
        saved = json.loads(RESULTS_PATH.read_text(encoding="utf-8"))
        main_db = SessionLocal()
        try:
            main_db.add(
                EvalRun(
                    top3_retrieval=saved["top3_retrieval"],
                    claim_faithfulness=saved["claim_faithfulness"],
                    exact_quote_match=saved["exact_quote_match"],
                    total_questions=saved["total_questions"],
                )
            )
            main_db.commit()
        finally:
            main_db.close()
    else:
        out = run_evaluation()
        print(
            f"Eval complete ({out['mode']} / {out['model']} | fallbacks={out['offline_fallback_count']}): "
            f"{out['passed_count']}/{out['total_questions']} passed | "
            f"Top-3={out['top3_retrieval']}% "
            f"Faithfulness={out['claim_faithfulness']}% "
            f"ExactQuote={out['exact_quote_match']}% "
            f"Refusals={out['correct_refusals']}%"
        )
