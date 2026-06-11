// MOCK: v2+ — replace with real API when backend implements audit log endpoints.

import type { AuditEntry } from "@/types";

/**
 * Detailed audit event used by the cluster-scoped audit screen.
 */
export interface ClusterAuditEvent {
  readonly timestamp: string;
  readonly actor: string;
  readonly event: string;
  readonly target: string;
  readonly sourceIp: string;
  readonly result: string;
}

export const CLUSTER_AUDIT_EVENTS: readonly ClusterAuditEvent[] = [
  { timestamp: "14:22:12",  actor: "analyst_ro",      event: "auth · scram-sha-256",        target: "—",                            sourceIp: "10.2.4.18",  result: "ok" },
  { timestamp: "14:22:08",  actor: "sasha",            event: "query · q_8a3f12",            target: "documents",                    sourceIp: "10.0.1.42",  result: "ok" },
  { timestamp: "14:18:02",  actor: "system",           event: "ddl · ALTER TABLE",           target: "documents.body_embedding_v2",  sourceIp: "—",          result: "ok" },
  { timestamp: "14:08:18",  actor: "sasha",            event: "embed-api · text-3-small",    target: "embedding model call",         sourceIp: "10.0.1.42",  result: "ok · 312ms" },
  { timestamp: "13:58:02",  actor: "ravi",             event: "grant · INSERT",              target: "documents to writer",          sourceIp: "10.0.1.21",  result: "ok" },
  { timestamp: "13:48:18",  actor: "system",           event: "model · CREATE",              target: "cohere/embed-v3@v1",           sourceIp: "—",          result: "ok" },
  { timestamp: "13:32:08",  actor: "devon",            event: "policy · CREATE",             target: "RLS · sessions.tenant_isolation", sourceIp: "10.0.1.99", result: "ok" },
  { timestamp: "13:22:18",  actor: "external_dash",    event: "auth · scram-sha-256",        target: "—",                            sourceIp: "203.0.113.14", result: "fail · bad password" },
  { timestamp: "13:22:11",  actor: "external_dash",    event: "auth · scram-sha-256",        target: "—",                            sourceIp: "203.0.113.14", result: "fail · bad password" },
  { timestamp: "12:48:02",  actor: "ravi",             event: "config · max_connections",    target: "1000 → 1500",                  sourceIp: "10.0.1.21",  result: "ok · restart-required queued" },
  { timestamp: "12:18:12",  actor: "sasha",            event: "ddl · CREATE INDEX",          target: "idx_documents_team",           sourceIp: "10.0.1.42",  result: "ok · 18s" },
  { timestamp: "11:48:08",  actor: "system",           event: "compaction",                  target: "documents L1 → L2",            sourceIp: "—",          result: "ok" },
  { timestamp: "11:32:44",  actor: "ravi",             event: "config · embedding.cache_size", target: "1024 MB → 2048 MB",          sourceIp: "10.0.1.21",  result: "ok · applied" },
  { timestamp: "11:18:02",  actor: "sasha",            event: "ddl · DROP INDEX",            target: "idx_documents_legacy",         sourceIp: "10.0.1.42",  result: "ok · 4s" },
  { timestamp: "10:58:12",  actor: "system",           event: "backup · snapshot",           target: "acme-prod · scheduled",        sourceIp: "—",          result: "ok · 1.2 GB" },
];

// Org-scoped audit entries matching the AuditEntry type from @/types.
export const ORG_AUDIT_ENTRIES: readonly AuditEntry[] = [
  { ts_ms: 1_737_124_920_000, plane: "control", tenant: null, actor: "admin",   method: "POST",   path: "/v1/tenants/acme-prod/keys",   status: 200 },
  { ts_ms: 1_737_124_800_000, plane: "control", tenant: null, actor: "admin",   method: "PATCH",  path: "/v1/tenants/acme-prod",         status: 200 },
  { ts_ms: 1_737_124_500_000, plane: "data",    tenant: "acme-prod",  actor: "a1b2c3d4e5f6", method: "POST",   path: "/v1/tables/documents/rows", status: 200 },
  { ts_ms: 1_737_124_200_000, plane: "data",    tenant: "acme-prod",  actor: "a1b2c3d4e5f6", method: "GET",    path: "/v1/tables",               status: 200 },
  { ts_ms: 1_737_123_800_000, plane: "data",    tenant: "acme-staging", actor: "ff0011223344", method: "POST",   path: "/v1/tables",               status: 201 },
  { ts_ms: 1_737_123_600_000, plane: "control", tenant: null, actor: "admin",   method: "DELETE", path: "/v1/tenants/old-tenant",        status: 200 },
  { ts_ms: 1_737_123_400_000, plane: "control", tenant: null, actor: "admin",   method: "POST",   path: "/v1/tenants",                  status: 201 },
  { ts_ms: 1_737_123_000_000, plane: "data",    tenant: "acme-prod",  actor: "a1b2c3d4e5f6", method: "PATCH",  path: "/v1/tables/documents/rows/42", status: 200 },
  { ts_ms: 1_737_122_800_000, plane: "control", tenant: null, actor: "admin",   method: "GET",    path: "/v1/audit",                    status: 200 },
  { ts_ms: 1_737_122_400_000, plane: "data",    tenant: "acme-prod",  actor: "b0b0b0b0b0b0", method: "POST",   path: "/v1/tables/documents/query", status: 200 },
  { ts_ms: 1_737_122_000_000, plane: "data",    tenant: "acme-prod",  actor: "a1b2c3d4e5f6", method: "DELETE", path: "/v1/tables/documents/rows/7", status: 200 },
  { ts_ms: 1_737_121_600_000, plane: "control", tenant: null, actor: "admin",   method: "POST",   path: "/v1/tenants/acme-prod/restore", status: 200 },
  { ts_ms: 1_737_121_200_000, plane: "control", tenant: null, actor: "admin",   method: "PATCH",  path: "/v1/tenants/acme-prod",         status: 400 },
  { ts_ms: 1_737_120_800_000, plane: "data",    tenant: "acme-staging", actor: "ff0011223344", method: "POST",   path: "/v1/tables/sessions/rows", status: 200 },
  { ts_ms: 1_737_120_400_000, plane: "control", tenant: null, actor: "admin",   method: "GET",    path: "/v1/health",                   status: 200 },
  { ts_ms: 1_737_120_000_000, plane: "data",    tenant: "acme-prod",  actor: "a1b2c3d4e5f6", method: "GET",    path: "/v1/tables/documents/schema", status: 200 },
];

/**
 * Returns org-scoped audit entries, newest first. Supports optional limit.
 */
export function getAudit(limit?: number): readonly AuditEntry[] {
  const entries = [...ORG_AUDIT_ENTRIES].sort((a, b) => b.ts_ms - a.ts_ms);
  return limit != null ? entries.slice(0, limit) : entries;
}

export function getClusterAuditEvents(): readonly ClusterAuditEvent[] {
  return CLUSTER_AUDIT_EVENTS;
}
