/**
 * `GET  /api/v1/tenants` — list every tenant.
 * `POST /api/v1/tenants` — create a new tenant.
 *
 * Proxies to `ll-cloud` at `${LL_CLOUD_URL}/v1/tenants` (default
 * `http://127.0.0.1:8081`).
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest): Promise<Response> {
  return proxyToBackend(req, "/v1/tenants");
}

export async function POST(req: NextRequest): Promise<Response> {
  return proxyToBackend(req, "/v1/tenants");
}
