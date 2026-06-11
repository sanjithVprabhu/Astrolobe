/**
 * `POST /api/v1/tables/[table]/rows` — insert a new row into `table`.
 *
 * Proxies to `ll-server` at `${LL_SERVER_URL}/v1/tables/{table}/rows`.
 * The `table` path segment is URL-encoded by Next.js when the URL
 * comes in; the dynamic `params.table` value is already decoded, so
 * we re-encode it to build the upstream path.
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
  return proxyToBackend(
    req,
    `/v1/tables/${encodeURIComponent(table)}/rows`,
  );
}
