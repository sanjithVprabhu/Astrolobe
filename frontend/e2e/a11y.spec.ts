/**
 * Accessibility E2E (axe-core).
 *
 * Runs axe-core against every major page and fails on any serious or
 * critical violation. Requires a running Next.js dev server (handled
 * by Playwright's webServer config).
 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ADMIN_EMAIL = "admin@astrolobe.io";
const ADMIN_PASSWORD = "astrolobe";

async function checkA11y(page: import("@playwright/test").Page, name: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  // Log every violation for the evidence file
  // eslint-disable-next-line no-console
  console.log(`[a11y] ${name}: ${results.violations.length} total, ${serious.length} serious/critical`);
  for (const v of results.violations) {
    // eslint-disable-next-line no-console
    console.log(`  - ${v.impact} ${v.id}: ${v.help} (${v.nodes.length} nodes)`);
  }
  expect(serious, `${name} has serious/critical a11y violations`).toHaveLength(0);
}

test.describe("Accessibility (axe-core)", () => {
  test("landing page", async ({ page }) => {
    await page.goto("/");
    await checkA11y(page, "/");
  });

  test("login page", async ({ page }) => {
    await page.goto("/login");
    await checkA11y(page, "/login");
  });

  test("dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /^Continue\s*$/ }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await checkA11y(page, "/dashboard");
  });

  test("cluster overview", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /^Continue\s*$/ }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto("/clusters/acme-prod/overview");
    await checkA11y(page, "/clusters/acme-prod/overview");
  });
});
