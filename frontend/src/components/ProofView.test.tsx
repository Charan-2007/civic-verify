import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ProofView } from "./ProofView";

describe("ProofView real evaluation states", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows 'Not yet measured' when no eval run exists", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          measured: false,
          top3_retrieval: null,
          claim_faithfulness: null,
          exact_quote_match: null,
          total_questions: 0,
          updated_at: null,
        }),
      }),
    );

    render(<ProofView onNavigateAsk={vi.fn()} />);
    await waitFor(() => {
      expect(screen.getByText("Not yet measured")).toBeTruthy();
    });
  });

  it("renders real KPI values, filters, and expandable expected-vs-actual rows", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          measured: true,
          top3_retrieval: 73.3,
          claim_faithfulness: 100.0,
          exact_quote_match: 100.0,
          correct_refusals: 90.0,
          total_questions: 2,
          passed_count: 1,
          model: "offline-deterministic",
          mode: "offline",
          updated_at: "2026-12-30T10:00:00Z",
          results: [
            {
              id: "A-01",
              category: "answerable",
              lang: "EN",
              question: "Borewell fee?",
              expected_status: "verified",
              actual_status: "verified",
              quote_verified: true,
              passed: true,
              note: "Matched Clause 1.2",
            },
            {
              id: "CL-01",
              category: "cross_language",
              lang: "TE",
              question: "బోర్‌వెల్ అనుమతి ఫీజు ఎంత?",
              expected_status: "verified",
              actual_status: "insufficient_evidence",
              quote_verified: false,
              passed: false,
              note: "Expected source circular not retrieved in top 3",
            },
          ],
        }),
      }),
    );

    render(<ProofView onNavigateAsk={vi.fn()} />);
    await waitFor(() => {
      expect(screen.getByText("73.3%")).toBeTruthy();
    });
    expect(screen.getByText("90.0%")).toBeTruthy();
    expect(screen.getByText("offline-deterministic")).toBeTruthy();

    // Expand failed row to inspect expected vs actual using accessible Details button
    fireEvent.click(screen.getByRole("button", { name: "Details for CL-01" }));
    expect(screen.getAllByText("insufficient_evidence").length).toBeGreaterThan(0);

    // Filter to failed only
    fireEvent.click(screen.getByRole("button", { name: "failed" }));
    expect(screen.queryByText("A-01")).toBeNull();
    expect(screen.getAllByText("CL-01").length).toBeGreaterThan(0);
  });
});
