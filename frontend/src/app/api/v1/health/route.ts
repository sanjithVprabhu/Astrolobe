/**
 * `GET /api/v1/health` — liveness probe.
 *
 * Proxies to `ll-server` at `${LL_SERVER_URL}/v1/health`. The backend
 * serves this without auth; the proxy still attaches the bearer
 * token (the server ignores it on this route).
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest): Promise<Response> {
  return proxyToBackend(req, "/v1/health");
}
