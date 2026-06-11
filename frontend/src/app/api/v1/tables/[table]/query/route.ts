/**
 * `POST /api/v1/tables/[table]/query` — run a hybrid query.
 *
 * Proxies to `ll-server` at `${LL_SERVER_URL}/v1/tables/{t}/query`.
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ table: string }> },
): Promise<Response> {
  const { table } = await params;
  return proxyToBackend(req, `/v1/tables/${encodeURIComponent(table)}/query`);
}
