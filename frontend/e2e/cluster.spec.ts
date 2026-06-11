/**
 * Cluster-scope smoke E2E.
 *
 * Covers:
 *   1. Overview screen loads for a known cluster id
 *   2. Workbench screen loads and shows the editor
 *   3. EXPLAIN visualizer loads
 *   4. Sidebar shows the cluster-scope nav groups
 */
import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = "admin@astrolobe.io";
const ADMIN_PASSWORD = "astrolobe";
const CLUSTER_ID = "acme-prod";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(ADMIN_EMAIL);
  await page.getByLabel("Password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: /^Continue\s*$/ }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.describe("Cluster-scope screens", () => {
  test("overview loads", async ({ page }) => {
    await signIn(page);
    const response = await page.goto(`/clusters/${CLUSTER_ID}/overview`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("body")).toBeVisible();
  });

  test("workbench loads and has a SQL editor", async ({ page }) => {
    await signIn(page);
    const response = await page.goto(`/clusters/${CLUSTER_ID}/workbench`);
    expect(response?.status()).toBe(200);
    // The workbench has a textarea for SQL
    const editor = page.locator("textarea").first();
    await expect(editor).toBeVisible({ timeout: 5000 });
  });

  test("EXPLAIN visualizer loads", async ({ page }) => {
    await signIn(page);
    const response = await page.goto(`/clusters/${CLUSTER_ID}/explain`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("body")).toBeVisible();
  });

  test("observability screens load (query-stats, metrics, logs)", async ({ page }) => {
    await signIn(page);
    for (const path of ["query-stats", "metrics", "logs"]) {
      const response = await page.goto(`/clusters/${CLUSTER_ID}/${path}`);
      expect(response?.status(), `${path} should return 200`).toBe(200);
    }
  });
});
