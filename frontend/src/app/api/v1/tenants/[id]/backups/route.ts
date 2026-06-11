/**
 * `GET  /api/v1/tenants/[id]/backups` — list backups for tenant `id`.
 * `POST /api/v1/tenants/[id]/backups` — create a new backup.
 *
 * Proxies to `ll-cloud` at `${LL_CLOUD_URL}/v1/tenants/{id}/backups`.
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
  return proxyToBackend(req, `/v1/tenants/${encodeURIComponent(id)}/backups`);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  return proxyToBackend(req, `/v1/tenants/${encodeURIComponent(id)}/backups`);
}
