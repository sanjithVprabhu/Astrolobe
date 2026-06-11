/**
 * `POST /api/v1/admin/flush` — force a flush of the memtable.
 *
 * Proxies to `ll-server` at `${LL_SERVER_URL}/v1/admin/flush`. The
 * server takes no body; the typed client still sends
 * `Content-Type: application/json`, which the proxy forwards as a
 * header (the empty body becomes an empty arrayBuffer).
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest): Promise<Response> {
  return proxyToBackend(req, "/v1/admin/flush");
}
