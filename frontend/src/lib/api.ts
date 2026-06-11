/**
 * Typed API client for the Astrolobe Console.
 *
 * Every function in this module maps to one backend endpoint, declared
 * with a request type, a response type, and an explicit return type so
 * call sites get full inference. The client talks to the **Next.js API
 * routes** under `/api/v1/...` (and `/api/metrics` for the Prometheus
 * scrape endpoint) — the routes proxy to `ll-server` and `ll-cloud`
 * with the appropriate credentials attached. The client never touches
 * the backend directly and never sees API keys.
 *
 * Conventions:
 *  - No React, no data-fetching hooks, no `"use client"` — this file
 *    is a pure utility and can be imported from Server Components,
 *    Client Components, Route Handlers, and scripts alike.
 *  - `credentials: "include"` is set on every request so the NextAuth
 *    session cookie rides along.
 *  - `Content-Type: application/json` is set on every non-GET request.
 *  - Non-2xx responses throw `ApiClientError` with the HTTP status and
 *    the parsed `error` message from the body (the backend always
 *    renders errors as `{ "error": "..." }`).
 *  - 204 No Content returns `undefined` (none of the current endpoints
 *    return 204, but the helper handles it defensively).
 *  - `/api/metrics` is Prometheus text format (`text/plain`); the
 *    content-type is detected inside `apiFetch` and the raw text is
 *    returned as a `string`.
 */

import type {
  AuditEntry,
  BackupInfo,
  CreateTableRequest,
  CreateTableResponse,
  CreateTenantRequest,
  ExplainResponse,
  HealthResponse,
  InsertResponse,
  MutateResponse,
  NlRequest,
  NlResponse,
  Provisioned,
  QueryRequest,
  QueryResponse,
  Role,
  RowRequest,
  SchemaResponse,
  TenantView,
} from "@/types";

// ──────────────────────────────────────────────────────────────────────────────
// Constants
// ──────────────────────────────────────────────────────────────────────────────

/** Base prefix for every versioned API route. */
const API_BASE = "/api/v1";

/** Prometheus metrics live at the API root, mirroring the backend layout
 *  (the backend exposes `GET /metrics` outside of `/v1`). */
const METRICS_PATH = "/api/metrics";

// ──────────────────────────────────────────────────────────────────────────────
// Error
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Thrown by every API function when the response is not 2xx.
 *
 * - `status` — the HTTP status code from the response.
 * - `message` — the parsed `error` field from the response body, or
 *   the status text (or raw body text) as a fallback when the body is
 *   not a `{"error": "..."}` JSON object.
 *
 * Network-level failures (e.g. DNS, offline, CORS rejection) are NOT
 * wrapped — they surface as the underlying `TypeError` from `fetch`.
 * Use `e instanceof ApiClientError` to discriminate HTTP errors from
 * transport errors.
 */
export class ApiClientError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Internal helper
// ──────────────────────────────────────────────────────────────────────────────

type Method = "GET" | "POST" | "PATCH" | "DELETE";

/**
 * Shared fetch helper. Every public function in this module routes its
 * request through `apiFetch` so the credential, header, and error logic
 * lives in exactly one place.
 *
 * Behaviour:
 *  - Sends `credentials: "include"` so the NextAuth session cookie
 *    is attached to every request.
 *  - Sets `Content-Type: application/json` on every non-GET request
 *    (regardless of whether a body is present, so the proxy can
 *    distinguish JSON routes at the edge).
 *  - On non-2xx: throws `ApiClientError` with `status` and a message
 *    extracted from the `error` field of the JSON body (or the raw
 *    body / status text as a fallback).
 *  - On 204: returns `undefined` as `T` (no current endpoint returns
 *    204, but the helper is defensive).
 *  - On 2xx with `Content-Type: application/json`: parses JSON and
 *    returns it as `T`.
 *  - Otherwise (e.g. `text/plain` for `/api/metrics`): returns the
 *    raw response text as `T`. Callers that want text declare `T`
 *    as `string` (see `getMetrics`).
 */
async function apiFetch<T>(
  method: Method,
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {};
  let serializedBody: BodyInit | undefined;
  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    if (body !== undefined) {
      serializedBody = JSON.stringify(body);
    }
  }

  const response = await fetch(path, {
    method,
    headers,
    body: serializedBody,
    credentials: "include",
  });

  if (!response.ok) {
    throw await buildApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.toLowerCase().includes("application/json")) {
    return (await response.json()) as T;
  }

  // Non-JSON 2xx (Prometheus `text/plain` for /api/metrics). Callers
  // that need text declare `T` as `string`.
  return (await response.text()) as T;
}

/**
 * Read a non-2xx response and turn it into a typed `ApiClientError`.
 * The backend always serializes errors as `{ "error": "<message>" }`;
 * if the body is not JSON (e.g. an HTML error page from a reverse
 * proxy in front of the Next.js route), we fall back to the raw body
 * text, then the HTTP status text.
 */
async function buildApiError(response: Response): Promise<ApiClientError> {
  const fallback = response.statusText || `HTTP ${response.status}`;
  try {
    const text = await response.text();
    if (text.length === 0) {
      return new ApiClientError(response.status, fallback);
    }
    try {
      const parsed: unknown = JSON.parse(text);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "error" in parsed &&
        typeof (parsed as { error: unknown }).error === "string"
      ) {
        return new ApiClientError(
          response.status,
          (parsed as { error: string }).error,
        );
      }
      return new ApiClientError(response.status, text);
    } catch {
      // Body was not JSON — surface the raw text.
      return new ApiClientError(response.status, text);
    }
  } catch {
    // Couldn't even read the body.
    return new ApiClientError(response.status, fallback);
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Tables
// ──────────────────────────────────────────────────────────────────────────────

/** Create a new table and return its server-assigned id. */
export async function createTable(
  req: CreateTableRequest,
): Promise<CreateTableResponse> {
  return apiFetch<CreateTableResponse>("POST", `${API_BASE}/tables`, req);
}

/** Insert a new row into `table`; returns the server-assigned row id. */
export async function insertRow(
  table: string,
  req: RowRequest,
): Promise<InsertResponse> {
  return apiFetch<InsertResponse>(
    "POST",
    `${API_BASE}/tables/${encodeURIComponent(table)}/rows`,
    req,
  );
}

/** Update an existing row in `table` (id-pinned). */
export async function updateRow(
  table: string,
  id: number,
  req: RowRequest,
): Promise<MutateResponse> {
  return apiFetch<MutateResponse>(
    "PATCH",
    `${API_BASE}/tables/${encodeURIComponent(table)}/rows/${encodeURIComponent(String(id))}`,
    req,
  );
}

/** Delete row `id` from `table` (`false` means the row did not exist). */
export async function deleteRow(
  table: string,
  id: number,
): Promise<MutateResponse> {
  return apiFetch<MutateResponse>(
    "DELETE",
    `${API_BASE}/tables/${encodeURIComponent(table)}/rows/${encodeURIComponent(String(id))}`,
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Queries
// ──────────────────────────────────────────────────────────────────────────────

/** Run a hybrid (vector + text + graph + filter) query and return ranked hits. */
export async function query(
  table: string,
  req: QueryRequest,
): Promise<QueryResponse> {
  return apiFetch<QueryResponse>(
    "POST",
    `${API_BASE}/tables/${encodeURIComponent(table)}/query`,
    req,
  );
}

/** Return the cost-model plan for a hybrid query, without executing it. */
export async function explain(
  table: string,
  req: QueryRequest,
): Promise<ExplainResponse> {
  return apiFetch<ExplainResponse>(
    "POST",
    `${API_BASE}/tables/${encodeURIComponent(table)}/explain`,
    req,
  );
}

/** Compile a natural-language query into a structured hybrid query and run it. */
export async function nlQuery(
  table: string,
  req: NlRequest,
): Promise<NlResponse> {
  return apiFetch<NlResponse>(
    "POST",
    `${API_BASE}/tables/${encodeURIComponent(table)}/nl`,
    req,
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Schema
// ──────────────────────────────────────────────────────────────────────────────

/** Fetch the schema (column list) of `table`. */
export async function getSchema(table: string): Promise<SchemaResponse> {
  return apiFetch<SchemaResponse>(
    "GET",
    `${API_BASE}/tables/${encodeURIComponent(table)}/schema`,
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Admin
// ──────────────────────────────────────────────────────────────────────────────

/** Force a flush of the engine's memtable to a `.vss` segment. */
export async function flush(): Promise<{ ok: true }> {
  return apiFetch<{ ok: true }>("POST", `${API_BASE}/admin/flush`);
}

/** Compact every segment into one fresh, fully-reindexed segment. */
export async function compact(): Promise<{ ok: true }> {
  return apiFetch<{ ok: true }>("POST", `${API_BASE}/admin/compact`);
}

/** Liveness probe — returns `{ status: "ok" }` if the service is up. */
export async function getHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("GET", `${API_BASE}/health`);
}

// ──────────────────────────────────────────────────────────────────────────────
// Tenants
// ──────────────────────────────────────────────────────────────────────────────

/** List every tenant visible to the control plane. */
export async function listTenants(): Promise<TenantView[]> {
  return apiFetch<TenantView[]>("GET", `${API_BASE}/tenants`);
}

/** Create a new tenant; the first API key is returned as plaintext. */
export async function createTenant(
  req: CreateTenantRequest,
): Promise<Provisioned> {
  return apiFetch<Provisioned>("POST", `${API_BASE}/tenants`, req);
}

/** Get the public view of one tenant (no key material). */
export async function getTenant(id: string): Promise<TenantView> {
  return apiFetch<TenantView>(
    "GET",
    `${API_BASE}/tenants/${encodeURIComponent(id)}`,
  );
}

/** Permanently delete a tenant and all its data. */
export async function deleteTenant(
  id: string,
): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(
    "DELETE",
    `${API_BASE}/tenants/${encodeURIComponent(id)}`,
  );
}

/** Issue a new API key for `id` with the given role (defaults to `read`). */
export async function addKey(
  id: string,
  role?: Role,
): Promise<Provisioned> {
  return apiFetch<Provisioned>(
    "POST",
    `${API_BASE}/tenants/${encodeURIComponent(id)}/keys`,
    role === undefined ? {} : { role },
  );
}

/** Suspend a tenant — data-plane requests will be rejected with 403. */
export async function suspendTenant(
  id: string,
): Promise<{ suspended: boolean }> {
  return apiFetch<{ suspended: boolean }>(
    "POST",
    `${API_BASE}/tenants/${encodeURIComponent(id)}/suspend`,
  );
}

/** Reactivate a previously suspended tenant. */
export async function activateTenant(
  id: string,
): Promise<{ suspended: boolean }> {
  return apiFetch<{ suspended: boolean }>(
    "POST",
    `${API_BASE}/tenants/${encodeURIComponent(id)}/activate`,
  );
}

/** Create a new backup for tenant `id` and return its metadata. */
export async function backupTenant(id: string): Promise<BackupInfo> {
  return apiFetch<BackupInfo>(
    "POST",
    `${API_BASE}/tenants/${encodeURIComponent(id)}/backups`,
  );
}

/** List every stored backup for tenant `id`, oldest first. */
export async function listBackups(id: string): Promise<BackupInfo[]> {
  return apiFetch<BackupInfo[]>(
    "GET",
    `${API_BASE}/tenants/${encodeURIComponent(id)}/backups`,
  );
}

/** Restore tenant `id` from a named backup (replaces the live data). */
export async function restoreTenant(
  id: string,
  name: string,
): Promise<{ restored: boolean }> {
  return apiFetch<{ restored: boolean }>(
    "POST",
    `${API_BASE}/tenants/${encodeURIComponent(id)}/restore`,
    { name },
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Audit + metrics
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Return the most recent audit-log entries (newest last). `limit`
 * defaults to the server's default page size when omitted.
 */
export async function getAudit(limit?: number): Promise<AuditEntry[]> {
  const params = new URLSearchParams();
  if (limit !== undefined) {
    params.set("limit", String(limit));
  }
  const qs = params.toString();
  return apiFetch<AuditEntry[]>(
    "GET",
    `${API_BASE}/audit${qs.length > 0 ? `?${qs}` : ""}`,
  );
}

/**
 * Fetch Prometheus metrics in text exposition format. The response is
 * returned as a raw string — the caller is responsible for any
 * parsing or rendering.
 */
export async function getMetrics(): Promise<string> {
  return apiFetch<string>("GET", METRICS_PATH);
}
