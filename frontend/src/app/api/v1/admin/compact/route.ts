/**
 * `POST /api/v1/admin/compact` — compact every segment into one.
 *
 * Proxies to `ll-server` at `${LL_SERVER_URL}/v1/admin/compact`.
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest): Promise<Response> {
  return proxyToBackend(req, "/v1/admin/compact");
}
