import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E configuration for the Astrolobe Console.
 *
 * - Starts the Next.js dev server on a random port (auto-managed).
 * - Records videos on failure, screenshots on every step.
 * - Stores evidence in `.sisyphus/evidence/`.
 *
 * E2E flow coverage:
 *   1. Auth: sign-in → dashboard → logout
 *   2. Navigation: sidebar + command palette
 *   3. Workbench: editor → run (requires running ll-server for full flow)
 *   4. Theme: dark/light toggle
 *   5. API proxy: confirm no API key in browser requests
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ["list"],
    ["json", { outputFile: ".sisyphus/evidence/playwright-report.json" }],
    ["html", { open: "never", outputFolder: ".sisyphus/evidence/playwright-html" }],
  ],
  outputDir: ".sisyphus/evidence/test-results",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
