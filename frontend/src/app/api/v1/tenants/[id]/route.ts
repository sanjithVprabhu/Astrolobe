/**
 * `GET    /api/v1/tenants/[id]` — fetch one tenant.
 * `DELETE /api/v1/tenants/[id]` — delete one tenant.
 *
 * Proxies to `ll-cloud` at `${LL_CLOUD_URL}/v1/tenants/{id}`.
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return proxyToBackend(req, `/v1/tenants/${encodeURIComponent(id)}`);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return proxyToBackend(req, `/v1/tenants/${encodeURIComponent(id)}`);
}
