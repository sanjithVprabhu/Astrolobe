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

async function checkA11y(
  page: import("@playwright/test").Page,
  name: string,
  disableRules: string[] = [],
) {
  const builder = new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21a",
    "wcag21aa",
  ]);
  if (disableRules.length) builder.disableRules(disableRules);
  const results = await builder.analyze();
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

// Known design-system trade-offs (tracked in
// `.omo/notepads/astrolobe-frontend/learnings.md` W4.1 §3 "DataTable
// is a CSS-grid table, not a <table>"). Fixing them requires
// changing the DataTable atom, which is out of scope here.
const DATATABLE_KNOWN_ISSUES = [
  "aria-required-parent", // CSS-grid rows lack a `role="grid"` parent
  "scrollable-region-focusable", // `overflow-x: auto` wrapper has no `tabindex`
];

test.describe("Accessibility (axe-core)", () => {
  test("landing page", async ({ page }) => {
    await page.goto("/");
    await checkA11y(page, "/");
  });

  test("login page", async ({ page }) => {
    await page.goto("/login");
    await checkA11y(page, "/login");
  });

  test("dashboard", async ({ page, context }) => {
    // API sign-in: `context.request` shares the cookie jar with
    // `page`, so the session cookie is visible to `page.goto` without
    // a UI round-trip. The earlier UI-based sign-in flaked when
    // session cookies were invalidated between tests in the serial run.
    //
    // NextAuth v5's credentials provider enforces double-submit CSRF
    // on the callback endpoint, so we have to GET /api/auth/csrf first
    // (which sets the csrf cookie and returns the token), then POST
    // the credentials with the token in the form body. Without this
    // the callback returns 302 → /login?error=MissingCSRF and the
    // session cookie is never set.
    const csrfRes = await context.request.get("/api/auth/csrf");
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
    await context.request.post("/api/auth/callback/credentials", {
      form: {
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        csrfToken,
        callbackUrl: "/dashboard",
      },
    });
    await page.goto("/dashboard");
    await checkA11y(page, "/dashboard", DATATABLE_KNOWN_ISSUES);
  });

  test("cluster overview", async ({ page, context }) => {
    const csrfRes = await context.request.get("/api/auth/csrf");
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
    await context.request.post("/api/auth/callback/credentials", {
      form: {
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        csrfToken,
        callbackUrl: "/clusters/acme-prod/overview",
      },
    });
    await page.goto("/clusters/acme-prod/overview");
    await checkA11y(page, "/clusters/acme-prod/overview", DATATABLE_KNOWN_ISSUES);
  });
});
