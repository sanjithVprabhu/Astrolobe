/**
 * `POST /api/v1/tenants/[id]/activate` — reactivate a suspended tenant.
 *
 * Proxies to `ll-cloud` at `${LL_CLOUD_URL}/v1/tenants/{id}/activate`.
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
  return proxyToBackend(req, `/v1/tenants/${encodeURIComponent(id)}/activate`);
}
