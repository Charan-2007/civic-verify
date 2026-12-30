import { expect, test } from "@playwright/test";

const AMENDED_MOCK = {
  answer:
    "The early-bird rebate is now 7.5% under the 2026 circular [1], updating the superseded 2025 rate of 5% [2].",
  status: "amended",
  action_step: "Pay before June 30, 2026 to claim the 7.5% rebate.",
  follow_ups: ["What is the late payment penalty?"],
  citations: [
    {
      id: 1,
      document_title: "Property Tax Amendment Circular 2026",
      clause_ref: "Section 2.1 (Amended)",
      page: 1,
      effective_date: "2026-04-01",
      doc_status: "active",
      verbatim_quote: "The early-bird rebate is revised from 5% to 7.5%.",
    },
    {
      id: 2,
      document_title: "Municipal Property Tax Circular 2025",
      clause_ref: "Section 2.1 (2025)",
      page: 2,
      effective_date: "2025-04-01",
      doc_status: "superseded",
      verbatim_quote: "Early-bird rebate of 5% on the base tax assessment amount.",
    },
  ],
  cached: false,
  remaining_quota: 9,
};

const VERIFIED_MOCK = {
  answer: "Residential borewell permit fee is Rs. 2,500 [1].",
  status: "verified",
  action_step: "Submit your application at the water office.",
  follow_ups: ["Is rainwater harvesting mandatory?"],
  citations: [
    {
      id: 10,
      document_title: "Water Supply Guidelines 2025",
      clause_ref: "Clause 1.2",
      page: 1,
      effective_date: "2025-06-15",
      doc_status: "active",
      verbatim_quote: "A non-refundable application fee of Rs. 2,500.",
    },
  ],
  cached: false,
  remaining_quota: 8,
};

const REFUSAL_MOCK = {
  answer: "Insufficient evidence in the loaded circulars.",
  status: "insufficient_evidence",
  action_step: "Contact your local municipal ward office.",
  follow_ups: ["What is the property tax rebate?"],
  citations: [],
  cached: false,
  remaining_quota: 7,
};

test.describe("Phase 2 Ask, AnswerCard, and EvidencePanel", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/health", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          db: "ok",
          chroma: "ok",
          redis: "memory_fallback",
          gemini_configured: false,
          doc_count: 3,
          active_doc_count: 2,
        }),
      }),
    );
  });

  test("renders Verified, Amended (timeline), No Evidence, and handles [2] + Esc focus return", async ({
    page,
  }) => {
    let callCount = 0;
    await page.route("**/api/query", async (route) => {
      callCount += 1;
      const body = route.request().postDataJSON();
      const q = String(body.query || "").toLowerCase();
      if (q.includes("passport") || q.includes("weather")) {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(REFUSAL_MOCK) });
      }
      if (q.includes("borewell")) {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(VERIFIED_MOCK) });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(AMENDED_MOCK) });
    });

    await page.goto("/");

    // Empty input cannot be sent
    await expect(page.getByRole("button", { name: "Verify" })).toBeDisabled();

    // "/" focuses textarea
    await page.keyboard.press("/");
    const textbox = page.getByRole("textbox");
    await expect(textbox).toBeFocused();

    // Ctrl+Enter sends Amended query
    await textbox.fill("property tax rebate");
    await page.keyboard.press("Control+Enter");
    await expect(page.getByText("Rule change timeline")).toBeVisible();

    // Click inline [2] pill -> opens quote 2 with page 2 & 01 Apr 2025
    const pill2 = page.getByRole("button", { name: /View citation 2:/i });
    await pill2.click();
    const drawer = page.getByRole("dialog", { name: "Source Evidence" });
    await expect(
      drawer.locator("blockquote"),
    ).toContainText("Early-bird rebate of 5% on the base tax assessment amount.");
    await expect(drawer.getByText("p. 2")).toBeVisible();
    await expect(drawer.getByText("01 Apr 2025")).toBeVisible();

    // Esc closes panel & returns focus to pill [2]
    await page.keyboard.press("Escape");
    await expect(page.getByText("Source Evidence")).toBeHidden();
    await expect(pill2).toBeFocused();

    // Verified sample
    await textbox.fill("borewell fee");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(page.getByText("Residential borewell permit fee is Rs. 2,500")).toBeVisible();

    // No Evidence sample
    await textbox.fill("passport weather");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(page.getByText("No matching circular rule found")).toBeVisible();

    expect(callCount).toBe(3);
  });

  test("handles 5 languages UI labels and recent queries persistence / broken storage", async ({
    page,
  }) => {
    await page.route("**/api/query", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(VERIFIED_MOCK) }),
    );

    await page.goto("/");
    await page.evaluate(() => window.localStorage.setItem("cv-recent-queries", "NOT_JSON"));
    await page.reload();
    await expect(page.getByRole("heading", { name: /Ask about civic rules/i })).toBeVisible();

    for (const [native, expectedHeadline] of [
      ["తెలుగు", "మునిసిపల్ నియమాలు"],
      ["हिन्दी", "नगर निगम नियम"],
      ["தமிழ்", "நகராட்சி விதிகளைக்"],
      ["ಕನ್ನಡ", "ನಗರಸಭೆ ನಿಯಮಗಳನ್ನು"],
      ["EN", "Ask about civic rules"],
    ] as const) {
      await page.getByRole("button", { name: native, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(expectedHeadline);
    }

    // Submit query -> persists across reload -> Clear history works
    await page.getByRole("textbox").fill("borewell fee persistence");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText("Recent questions")).toBeVisible();
    await page.reload();
    await expect(page.getByText("borewell fee persistence")).toBeVisible();
    await page.getByRole("button", { name: /Clear history/i }).click();
    await expect(page.getByText("Recent questions")).toBeHidden();
  });

  test("simulates 429, 500, and offline errors gracefully", async ({ page }) => {
    // 429
    await page.route("**/api/query", (route) =>
      route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Daily limit reached.", remaining_quota: 0 }),
      }),
    );
    await page.goto("/");
    await page.getByRole("textbox").fill("test 429");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText(/Daily limit reached/i).first()).toBeVisible();

    // 500 with Retry
    await page.route("**/api/query", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Internal server error" }),
      }),
    );
    await page.getByRole("textbox").fill("test 500");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText(/Internal server error/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();

    // Offline / network abort
    await page.route("**/api/query", (route) => route.abort("internetdisconnected"));
    await page.getByRole("button", { name: "Retry" }).click();
    await expect(page.getByText(/You appear to be offline/i)).toBeVisible();
  });

  test("no sideways scroll at 360, 375, 768, 1440 px", async ({ page }) => {
    await page.route("**/api/query", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(AMENDED_MOCK) }),
    );
    await page.goto("/");
    await page.getByRole("textbox").fill("property tax rebate");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText("Rule change timeline")).toBeVisible();

    for (const width of [360, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 812 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Horizontal overflow detected at ${width}px`).toBe(false);
    }
  });
});
