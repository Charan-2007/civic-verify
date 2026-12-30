import json
from pathlib import Path

from eval import QUESTIONS_PATH, run_evaluation


def test_eval_runs_end_to_end_and_metrics_match_manual_calculation(tmp_path: Path):
    out_file = tmp_path / "eval_results.json"
    summary = run_evaluation(questions_path=QUESTIONS_PATH, results_path=out_file)

    assert out_file.exists()
    saved = json.loads(out_file.read_text(encoding="utf-8"))

    for key in (
        "measured",
        "top3_retrieval",
        "claim_faithfulness",
        "exact_quote_match",
        "correct_refusals",
        "total_questions",
        "model",
        "mode",
        "updated_at",
        "results",
    ):
        assert key in saved

    assert saved["measured"] is True
    assert saved["total_questions"] == 50
    assert len(saved["results"]) == 50

    # Re-calculate correct_refusals by hand from per-question results
    no_ev = [r for r in saved["results"] if r["category"] == "no_evidence"]
    assert len(no_ev) == 10
    manual_refusal_pct = round(
        (sum(1 for r in no_ev if r["actual_status"] == "insufficient_evidence") / len(no_ev)) * 100.0,
        1,
    )
    assert manual_refusal_pct == saved["correct_refusals"]
    assert manual_refusal_pct == summary["correct_refusals"]
