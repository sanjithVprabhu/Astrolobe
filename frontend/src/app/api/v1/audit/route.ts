/**
 * `GET /api/v1/audit?limit=N` — most recent audit-log entries.
 *
 * Proxies to `ll-cloud` at `${LL_CLOUD_URL}/v1/audit`. The optional
 * `?limit=N` query string is forwarded verbatim from the inbound
 * request by the proxy (it reads `req.nextUrl.search`).
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest): Promise<Response> {
  return proxyToBackend(req, "/v1/audit");
}
