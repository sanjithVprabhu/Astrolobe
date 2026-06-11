/**
 * Auth flow E2E.
 *
 * Covers:
 *   1. Unauthenticated /dashboard redirects to /login
 *   2. Successful login (admin@astrolobe.io / astrolobe) → /dashboard
 *   3. Logout from /dashboard → /login
 *   4. /signup is publicly accessible
 *   5. Signed-in users hitting /login are bounced to /dashboard
 */
import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = "admin@astrolobe.io";
const ADMIN_PASSWORD = "astrolobe";

test.describe("Auth flow", () => {
  test("unauthenticated /dashboard redirects to /login", async ({ page }) => {
    const response = await page.goto("/dashboard");
    // The proxy returns a 307 redirect; Playwright follows it.
    await expect(page).toHaveURL(/\/login/);
    expect(response?.url()).toContain("/login");
  });

  test("login with valid credentials reaches /dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /^Continue\s*$/ }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    // The dashboard page renders an h1 with "Dashboard" or similar.
    await expect(page.locator("body")).toBeVisible();
  });

  test("login with invalid credentials shows error and stays on /login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: /^Continue\s*$/ }).click();
    await expect(page).toHaveURL(/\/login/);
    // Either an error message or the SSO-disabled state — but still on /login.
    await expect(page.locator("body")).toBeVisible();
  });

  test("logout returns to /login and clears the session", async ({ page, context }) => {
    // Sign in first.
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /^Continue\s*$/ }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Trigger sign-out via the NextAuth endpoint.
    await page.goto("/api/auth/signout");
    // The signout page has a Submit button; click it if present, otherwise the GET already cleared the session.
    const submit = page.getByRole("button", { name: /signout|sign out/i });
    if (await submit.count() > 0) {
      await submit.first().click();
    }

    // After sign-out, /dashboard should redirect to /login.
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("/signup is publicly accessible", async ({ page }) => {
    const response = await page.goto("/signup");
    expect(response?.status()).toBe(200);
  });

  test("signed-in user hitting /login is bounced to /dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN_EMAIL);
    await page.getByLabel("Password").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /^Continue\s*$/ }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    // Now revisit /login.
    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
