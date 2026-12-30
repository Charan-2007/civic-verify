import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CitizenView } from "./CitizenView";
import { useState } from "react";
import type { LangCode } from "@/types/api";

function Wrapper() {
  const [lang, setLang] = useState<LangCode>("EN");
  return (
    <CitizenView
      lang={lang}
      onLangChange={setLang}
      onCitationsChange={vi.fn()}
      onOpenCitation={vi.fn()}
    />
  );
}

describe("CitizenView behavior", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (String(url).includes("/api/health")) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              db: "ok",
              chroma: "ok",
              redis: "memory_fallback",
              gemini_configured: false,
              doc_count: 3,
              active_doc_count: 2,
            }),
          });
        }
        return new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                ok: true,
                status: 200,
                json: async () => ({
                  answer: "Mock verified answer [1].",
                  status: "verified",
                  action_step: "Next step.",
                  follow_ups: [],
                  citations: [
                    {
                      id: 1,
                      document_title: "Water Circular",
                      clause_ref: "Clause 1.2",
                      page: 1,
                      effective_date: "2025-06-15",
                      doc_status: "active",
                      verbatim_quote: "Permit fee is Rs. 2,500.",
                    },
                  ],
                  cached: false,
                  remaining_quota: 9,
                }),
              }),
            40,
          ),
        );
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("handles corrupted localStorage without crashing", () => {
    window.localStorage.setItem("cv-recent-queries", "{broken json!!!");
    render(<Wrapper />);
    expect(screen.getByRole("heading", { name: /Ask about civic rules/i })).toBeTruthy();
  });

  it("disables Verify button on empty input and guards double clicks", async () => {
    render(<Wrapper />);
    const submit = screen.getByRole("button", { name: "Verify" });
    expect((submit as HTMLButtonElement).disabled).toBe(true);

    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "borewell permit fee" } });
    expect((submit as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(submit);
    fireEvent.click(submit);

    await waitFor(() => {
      expect(screen.getByText(/Mock verified answer/i)).toBeTruthy();
    });

    const queryCalls = (fetch as ReturnType<typeof vi.fn>).mock.calls.filter((c) =>
      String(c[0]).includes("/api/query"),
    );
    expect(queryCalls.length).toBe(1);
  });

  it("updates UI labels when switching language to Telugu", () => {
    render(<Wrapper />);
    fireEvent.click(screen.getByRole("button", { name: "తెలుగు" }));
    expect(
      screen.getByRole("heading", { name: /మునిసిపల్ నియమాలు అడగండి/i }),
    ).toBeTruthy();
  });
});
