/**
 * `POST /api/v1/tables` — create a new table.
 *
 * Proxies to `ll-server` at `${LL_SERVER_URL}/v1/tables` (default
 * `http://127.0.0.1:8080`). Body is a `CreateTableRequest`.
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest): Promise<Response> {
  return proxyToBackend(req, "/v1/tables");
}
