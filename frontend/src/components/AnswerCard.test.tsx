import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { AnswerCard } from "./AnswerCard";
import type { QueryResponse } from "@/types/api";

function makeResponse(status: QueryResponse["status"]): QueryResponse {
  return {
    answer: "Sample answer text [1].",
    status,
    action_step: "Check with the municipal ward office.",
    follow_ups: ["Follow up question?"],
    citations:
      status === "insufficient_evidence"
        ? []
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

describe("AnswerCard status badges", () => {
  it("shows icon and text for verified state", () => {
    const { container } = render(
      <AnswerCard
        response={makeResponse("verified")}
        lang="EN"
        onCitationClick={vi.fn()}
        onFollowUpClick={vi.fn()}
      />,
    );
    const label = screen.getByText("Verified");
    expect(label).toBeTruthy();
    const badge = label.parentElement;
    expect(badge?.querySelector("svg")).toBeTruthy();
    expect(container.querySelector("article")).toBeTruthy();
  });

  it("shows icon and text for amended state", () => {
    render(
      <AnswerCard
        response={makeResponse("amended")}
        lang="EN"
        onCitationClick={vi.fn()}
        onFollowUpClick={vi.fn()}
      />,
    );
    const label = screen.getByText("Amended · Check Date");
    expect(label).toBeTruthy();
    expect(label.parentElement?.querySelector("svg")).toBeTruthy();
  });

  it("shows icon and text for insufficient_evidence state", () => {
    render(
      <AnswerCard
        response={makeResponse("insufficient_evidence")}
        lang="EN"
        onCitationClick={vi.fn()}
        onFollowUpClick={vi.fn()}
      />,
    );
    const label = screen.getByText("Insufficient Evidence");
    expect(label).toBeTruthy();
    expect(label.parentElement?.querySelector("svg")).toBeTruthy();
  });
});
