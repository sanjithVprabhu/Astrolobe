/**
 * `POST /api/v1/tenants/[id]/keys` — issue a new API key for tenant `id`.
 *
 * Proxies to `ll-cloud` at `${LL_CLOUD_URL}/v1/tenants/{id}/keys`. The
 * body is `{ role? }`; the typed client always sends an object
 * (possibly `{}`) so the proxy never has to invent a body.
 */
import type { NextRequest } from "next/server";

import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return proxyToBackend(req, `/v1/tenants/${encodeURIComponent(id)}/keys`);
}
