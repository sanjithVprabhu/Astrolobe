/**
 * `GET /api/v1/tables/[table]/schema` — fetch the table's schema.
 *
 * Proxies to `ll-server` at `${LL_SERVER_URL}/v1/tables/{t}/schema`.
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ table: string }> },
): Promise<Response> {
  const { table } = await params;
  return proxyToBackend(
    req,
    `/v1/tables/${encodeURIComponent(table)}/schema`,
  );
}
