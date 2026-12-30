import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AnswerCard } from "./AnswerCard";
import type { QueryResponse } from "@/types/api";

function makeResponse(status: QueryResponse["status"]): QueryResponse {
  return {
    answer:
      status === "amended"
        ? "Rebate raised from 5% to 7.5% [1], updating the 2025 rule [2]."
        : "Sample answer text [1].",
    status,
    action_step: "Check with the municipal ward office.",
    follow_ups: ["Follow up question?"],
    citations:
      status === "insufficient_evidence"
        ? []
        : status === "amended"
          ? [
              {
                id: 1,
                document_title: "Property Tax Amendment Circular 2026",
                clause_ref: "Section 2.1 (Amended)",
                page: 1,
                effective_date: "2026-04-01",
                doc_status: "active",
                verbatim_quote: "Early-bird rebate is revised from 5% to 7.5%.",
              },
              {
                id: 2,
                document_title: "Municipal Property Tax Circular 2025",
                clause_ref: "Section 2.1",
                page: 1,
                effective_date: "2025-04-01",
                doc_status: "superseded",
                verbatim_quote: "Early-bird rebate of 5% on base tax assessment.",
              },
            ]
          : [
              {
                id: 1,
                document_title: "Property Tax Circular 2026",
                clause_ref: "Section 2.1",
                page: 1,
                effective_date: "2026-04-01",
                doc_status: "active",
                verbatim_quote: "Early-bird rebate is 7.5% on the base assessment amount.",
              },
            ],
    cached: false,
    remaining_quota: 9,
  };
}

describe("AnswerCard status badges and layout", () => {
  it("shows icon and text for verified state", () => {
    render(
      <AnswerCard
        response={makeResponse("verified")}
        lang="EN"
        onCitationClick={vi.fn()}
        onFollowUpClick={vi.fn()}
      />,
    );
    const label = screen.getByText("Verified");
    expect(label).toBeTruthy();
    expect(label.parentElement?.querySelector("svg")).toBeTruthy();
  });

  it("shows amended badge, timeline, and triggers citation [2] click", () => {
    const onCitationClick = vi.fn();
    render(
      <AnswerCard
        response={makeResponse("amended")}
        lang="EN"
        onCitationClick={onCitationClick}
        onFollowUpClick={vi.fn()}
      />,
    );
    const label = screen.getByText("Amended · Check Date");
    expect(label).toBeTruthy();
    expect(label.parentElement?.querySelector("svg")).toBeTruthy();
    expect(screen.getByText("Rule change timeline")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /View citation 2/i }));
    expect(onCitationClick).toHaveBeenCalledWith(1, expect.any(HTMLElement));
  });

  it("shows calm no-evidence view with searched query", () => {
    render(
      <AnswerCard
        response={makeResponse("insufficient_evidence")}
        lang="EN"
        question="tomorrow weather"
        onCitationClick={vi.fn()}
        onFollowUpClick={vi.fn()}
      />,
    );
    const label = screen.getByText("Insufficient Evidence");
    expect(label).toBeTruthy();
    expect(label.parentElement?.querySelector("svg")).toBeTruthy();
    expect(screen.getByText(/No matching circular rule found/i)).toBeTruthy();
    expect(screen.getByText(/tomorrow weather/i)).toBeTruthy();
  });
});
