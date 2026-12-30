import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function setTheme(page: import("@playwright/test").Page, theme: "dark" | "light") {
  await page.evaluate((t) => {
    window.localStorage.setItem("cv-theme", t);
    if (t === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, theme);
}

test.describe("Phase 1 routing and accessibility", () => {
  test("loads /, /proof, /admin directly and supports Back/Forward", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/proof");
    await expect(page.getByRole("heading", { name: /Verification Benchmark/i })).toBeVisible();

    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /Admin Console/i })).toBeVisible();

    // Test SPA navigation + Back / Forward
    await page.goto("/");
    await page.locator("nav:visible a[href='/proof']").first().click();
    await expect(page).toHaveURL(/\/proof$/);
    await expect(page.getByRole("heading", { name: /Verification Benchmark/i })).toBeVisible();

    await page.locator("nav:visible a[href='/admin']").first().click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: /Admin Console/i })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/proof$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/proof$/);
  });

  for (const theme of ["dark", "light"] as const) {
    test(`axe has no serious or critical issues on /, /proof, /admin (${theme})`, async ({
      page,
    }) => {
      for (const route of ["/", "/proof", "/admin"]) {
        await page.goto(route);
        await setTheme(page, theme);
        await page.waitForTimeout(150);

        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa"])
          .analyze();

        const severe = results.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );
        expect(
          severe,
          `Axe violations on ${route} (${theme}): ${JSON.stringify(
            severe.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
          )}`,
        ).toEqual([]);
      }
    });
  }
});
