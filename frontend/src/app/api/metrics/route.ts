/**
 * `GET /api/metrics` — Prometheus metrics in text exposition format.
 *
 * Proxies to `ll-cloud` at `${LL_CLOUD_URL}/metrics` (note: NO `/v1`
 * prefix — `/metrics` lives at the root of the control plane, mirroring
 * the backend layout). The body is `text/plain`, NOT JSON; the proxy
 * streams the bytes through unchanged and forwards the `Content-Type`
 * header from the upstream so the frontend's `apiFetch` (which
 * detects non-JSON content types) returns the raw text.
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest): Promise<Response> {
  return proxyToBackend(req, "/metrics");
}
