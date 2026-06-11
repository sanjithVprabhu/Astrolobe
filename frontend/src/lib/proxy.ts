/**
 * Server-side proxy from Next.js API routes to the LL backend.
 *
 * Architecture:
 *   Browser  →  /api/v1/* (this proxy)  →  LL_SERVER_URL  (data plane)
 *                                            LL_CLOUD_URL   (control plane)
 *
 * Why a proxy at all?
 *   - The browser must never see `LL_API_KEY`. The proxy lives in the
 *     Node.js runtime, reads the key from `process.env`, attaches it
 *     as `Authorization: Bearer <key>`, and forwards everything else.
 *   - The browser → Next.js route leg is same-origin, so no CORS
 *     dance is required on either end.
 *
 * Each route handler under `app/api/v1/.../route.ts` is a thin shim
 * that calls `proxyToBackend(req, targetPath)`. The proxy:
 *
 *   1. Verifies `LL_API_KEY` is set (else 503 — surfaces "not
 *      configured" cleanly to the frontend's `ApiClientError`).
 *   2. Picks the right base URL by inspecting `targetPath`:
 *        data plane    → `LL_SERVER_URL` (default `http://127.0.0.1:8080`)
 *                        for `/v1/tables/*`, `/v1/admin/*`, `/v1/health`
 *        control plane → `LL_CLOUD_URL`  (default `http://127.0.0.1:8081`)
 *                        for `/v1/tenants/*`, `/v1/audit`, `/metrics`
 *   3. Forwards method, body, and most headers. `host`, `cookie`,
 *      and any incoming `authorization` are stripped — we set our
 *      own `Authorization: Bearer <LL_API_KEY>` header.
 *   4. Appends the inbound query string to the upstream URL.
 *   5. Returns the upstream response with `set-cookie` and other
 *      hop-by-hop headers stripped (the backend has no business
 *      setting cookies for the browser — the session rides on the
 *      NextAuth cookie set by `/api/auth/*`).
 *
 * Error semantics:
 *   - 503 if `LL_API_KEY` is missing.
 *   - Any other upstream status is passed through unchanged,
 *     including 401/403/404/5xx. The frontend's `ApiClientError`
 *     throws on these; the route protection lives in `proxy.ts`
 *     (NextAuth) which excludes `/api/*` from its matcher.
 */

import "server-only";
import type { NextRequest } from "next/server";

/** Default data-plane URL when `LL_SERVER_URL` is unset (dev convenience). */
const DEFAULT_LL_SERVER_URL = "http://127.0.0.1:8080";
/** Default control-plane URL when `LL_CLOUD_URL` is unset (dev convenience). */
const DEFAULT_LL_CLOUD_URL = "http://127.0.0.1:8081";

/**
 * Path prefixes served by the data plane (`ll-server`). Order is
 * significant: longer prefixes must come first if any were ever
 * to be a prefix of another (none currently are, but this is the
 * safe default). All entries must start with a leading slash and
 * NOT include a trailing slash.
 */
const DATA_PLANE_PREFIXES: readonly string[] = [
  "/v1/tables",
  "/v1/admin",
  "/v1/health",
];

/**
 * Hop-by-hop response headers (RFC 7230 §6.1) that must not be
 * forwarded by a proxy, plus `set-cookie` which we strip for the
 * same reason we strip `cookie` from the request — the data plane
 * doesn't manage browser auth state.
 */
const HOP_BY_HOP_OR_COOKIE = new Set<string>([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "set-cookie",
]);

/**
 * Inbound request headers we deliberately drop before forwarding
 * to the backend. We strip `host` (the backend has its own), `cookie`
 * (the NextAuth session is meaningless to the data plane), and the
 * inbound `authorization` (we attach our own). `content-length` is
 * recomputed by `fetch`.
 */
const STRIPPED_REQUEST_HEADERS = new Set<string>([
  "host",
  "cookie",
  "authorization",
  "content-length",
]);

/**
 * Pick the correct backend base URL for `path`. The path should be
 * the absolute backend path (e.g. `/v1/tables/foo/rows`), starting
 * with a leading slash.
 */
function pickBaseUrl(path: string): string {
  for (const prefix of DATA_PLANE_PREFIXES) {
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      return process.env.LL_SERVER_URL ?? DEFAULT_LL_SERVER_URL;
    }
  }
  return process.env.LL_CLOUD_URL ?? DEFAULT_LL_CLOUD_URL;
}

/**
 * Copy response headers, dropping hop-by-hop and `set-cookie`.
 * `set-cookie` is the one the spec explicitly calls out — we never
 * want the data plane to silently manage browser cookies.
 */
function filterResponseHeaders(headers: Headers): Headers {
  const out = new Headers();
  headers.forEach((value, key) => {
    if (HOP_BY_HOP_OR_COOKIE.has(key.toLowerCase())) return;
    out.set(key, value);
  });
  return out;
}

/**
 * Build the upstream `fetch` headers: forward most inbound headers,
 * strip the ones we don't want, then add our own `authorization`.
 */
function buildUpstreamHeaders(req: NextRequest, apiKey: string): Headers {
  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) return;
    headers.set(key, value);
  });
  headers.set("authorization", `Bearer ${apiKey}`);
  return headers;
}

/**
 * The response we return when `LL_API_KEY` is missing on the server.
 * 503 (Service Unavailable) is the right code: the server itself is
 * configured wrong, not the client. We return a JSON body shaped
 * like the backend's `AppError` (`{"error": "..."}`) so the
 * frontend's `buildApiError` parses it as a normal `ApiClientError`.
 */
function missingApiKeyResponse(): Response {
  return new Response(
    JSON.stringify({
      error: "Backend API key is not configured on the server",
    }),
    {
      status: 503,
      headers: { "content-type": "application/json" },
    },
  );
}

/**
 * Forward `req` to the LL backend, then return the upstream response
 * to the browser.
 *
 * @param req         The inbound `NextRequest` from the browser.
 * @param targetPath  Absolute path on the backend (e.g.
 *                    `/v1/tables/${table}/rows`). Path segments
 *                    should already be URL-encoded by the caller.
 *                    The query string is taken from `req.nextUrl`.
 * @param init        Optional overrides for the upstream `fetch`
 *                    (e.g. `{ signal }`). The proxy sets `method`,
 *                    `headers`, `body`, and `cache: "no-store"`
 *                    for you; the `init` fields take precedence.
 */
export async function proxyToBackend(
  req: NextRequest,
  targetPath: string,
  init?: Omit<RequestInit, "method" | "headers" | "body" | "cache">,
): Promise<Response> {
  const apiKey = process.env.LL_API_KEY;
  if (!apiKey) {
    return missingApiKeyResponse();
  }

  const baseUrl = pickBaseUrl(targetPath);
  // `req.nextUrl.search` is `""` when there's no query string, and
  // otherwise includes the leading `?` (e.g. `?limit=10`). We can
  // safely concatenate without re-checking.
  const search = req.nextUrl.search;
  const url = `${baseUrl}${targetPath}${search}`;

  // For methods that can carry a body, read it once. `arrayBuffer()`
  // works for JSON, formdata, octet-stream — we don't care about
  // the shape, we just forward the bytes verbatim. For GET/HEAD we
  // forward no body even if the caller sent one (defensive; the
  // typed client never does).
  let body: BodyInit | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    body = await req.arrayBuffer();
  }

  const headers = buildUpstreamHeaders(req, apiKey);

  const upstream = await fetch(url, {
    method: req.method,
    headers,
    body,
    // Never cache the upstream response at the Next.js data-cache
    // layer. The route segment is already `force-dynamic`, but
    // `fetch` defaults to `force-cache` in static contexts; this
    // belt-and-braces explicit opt-out keeps it that way even if a
    // future change flips the route's dynamic mode.
    cache: "no-store",
    ...init,
  });

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: filterResponseHeaders(upstream.headers),
  });
}
