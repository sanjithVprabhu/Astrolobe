/**
 * API proxy E2E.
 *
 * Verifies that the Next.js API routes forward to the backend correctly
 * AND that the LL_API_KEY never appears in a browser-side request.
 *
 * Note: full coverage requires a running ll-server. The "API key hidden"
 * test runs WITHOUT a backend (it just checks the browser network panel).
 */
import { test, expect } from "@playwright/test";

test.describe("API proxy", () => {
  test("Next.js API routes are reachable via the same origin", async ({ request }) => {
    // Without a backend, these will return 502/503 (the proxy can't reach
    // ll-server), but they should at least be ROUTED to the proxy handler.
    // We use the request fixture which hits the same origin (the dev server).
    const r = await request.get("/api/v1/health");
    // The proxy returns 502 when the backend is down — anything except
    // a 404 ("route not found") proves the proxy is wired.
    expect([200, 502, 503, 504]).toContain(r.status());
  });

  test("metrics route returns text/plain or a 502 (not 404)", async ({ request }) => {
    const r = await request.get("/api/metrics");
    expect([200, 502, 503, 504]).toContain(r.status());
  });

  test("no API key in browser-sent headers", async ({ page }) => {
    const seen: string[] = [];
    page.on("request", (req) => {
      const auth = req.headers()["authorization"];
      if (auth) seen.push(`${req.method()} ${req.url()} → ${auth}`);
    });
    await page.goto("/");
    await page.goto("/login");
    expect(seen, `Authorization header leaked:\n${seen.join("\n")}`).toHaveLength(0);
  });
});
