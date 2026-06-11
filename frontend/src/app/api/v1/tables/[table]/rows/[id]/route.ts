/**
 * `PATCH /api/v1/tables/[table]/rows/[id]`  — update row `id`.
 * `DELETE /api/v1/tables/[table]/rows/[id]` — delete row `id`.
 *
 * Proxies to `ll-server` at `${LL_SERVER_URL}/v1/tables/{t}/rows/{id}`.
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ table: string; id: string }> },
): Promise<Response> {
  const { table, id } = await params;
  return proxyToBackend(
    req,
    `/v1/tables/${encodeURIComponent(table)}/rows/${encodeURIComponent(id)}`,
  );
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ table: string; id: string }> },
): Promise<Response> {
  const { table, id } = await params;
  return proxyToBackend(
    req,
    `/v1/tables/${encodeURIComponent(table)}/rows/${encodeURIComponent(id)}`,
  );
}
