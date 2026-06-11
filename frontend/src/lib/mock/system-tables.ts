// MOCK: v2+ — replace with real _system.* query results when backend implements system table endpoints.

/**
 * Descriptor for one _system.* table in the catalog sidebar.
 */
export interface SystemTableDescriptor {
  readonly name: string;
  readonly purpose: string;
}

/**
 * Row from _system.compactions.
 */
export interface CompactionRow {
  readonly id: string;
  readonly tableName: string;
  readonly srcTier: string;
  readonly dstTier: string;
  readonly state: "running" | "done" | "failed" | "pending";
  readonly throughputMb: string;
  readonly srcBytes: string;
  readonly dstBytes: string;
  readonly startedAt: string;
}

export const SYSTEM_TABLES: readonly SystemTableDescriptor[] = [
  { name: "compactions",       purpose: "ongoing & recent · queue & throughput" },
  { name: "embedding_jobs",    purpose: "job queue per model" },
  { name: "model_registry",    purpose: "models & dimensions" },
  { name: "query_stats",       purpose: "aggregated per hash · pg_stat_statements" },
  { name: "recent_queries",    purpose: "last 10k queries · raw" },
  { name: "wal_status",        purpose: "LSN · group commit · fsync" },
  { name: "buffer_pool_stats", purpose: "hit rate per component" },
  { name: "connections",       purpose: "active + idle" },
  { name: "locks",             purpose: "current lock holders" },
  { name: "transactions",      purpose: "open transactions · MVCC tip" },
  { name: "files",             purpose: "every immutable file" },
  { name: "zone_maps",         purpose: "per-file zone-map summary" },
  { name: "bloom_filters",     purpose: "per-file bloom stats" },
  { name: "tables",            purpose: "catalog" },
  { name: "columns",           purpose: "catalog" },
  { name: "indexes",           purpose: "catalog" },
];

export const COMPACTIONS_MOCK: readonly CompactionRow[] = [
  { id: "c_8214", tableName: "documents",     srcTier: "L1", dstTier: "L2", state: "running", throughputMb: "62 MB/s", srcBytes: "82 MB",  dstBytes: "—",     startedAt: "14:22:11" },
  { id: "c_8213", tableName: "sessions",      srcTier: "L0", dstTier: "L1", state: "done",    throughputMb: "84 MB/s", srcBytes: "44 MB",  dstBytes: "44 MB", startedAt: "14:18:02" },
  { id: "c_8212", tableName: "audit_log",     srcTier: "L2", dstTier: "L3", state: "done",    throughputMb: "52 MB/s", srcBytes: "412 MB", dstBytes: "401 MB", startedAt: "14:02:18" },
  { id: "c_8211", tableName: "documents",     srcTier: "L0", dstTier: "L1", state: "done",    throughputMb: "78 MB/s", srcBytes: "21 MB",  dstBytes: "21 MB", startedAt: "13:48:12" },
  { id: "c_8210", tableName: "embeddings_v2", srcTier: "L1", dstTier: "L2", state: "done",    throughputMb: "68 MB/s", srcBytes: "182 MB", dstBytes: "180 MB", startedAt: "13:31:08" },
  { id: "c_8209", tableName: "sessions",      srcTier: "L1", dstTier: "L2", state: "done",    throughputMb: "72 MB/s", srcBytes: "56 MB",  dstBytes: "55 MB", startedAt: "13:12:44" },
  { id: "c_8208", tableName: "documents",     srcTier: "L2", dstTier: "L3", state: "done",    throughputMb: "48 MB/s", srcBytes: "620 MB", dstBytes: "610 MB", startedAt: "12:48:02" },
];

export function getSystemTables(): readonly SystemTableDescriptor[] {
  return SYSTEM_TABLES;
}

export function getCompactions(): readonly CompactionRow[] {
  return COMPACTIONS_MOCK;
}

export function getSystemTableData(
  tableName: string,
): readonly Record<string, string>[] | null {
  switch (tableName) {
    case "compactions":
      return COMPACTIONS_MOCK.map((r) => ({
        id: r.id,
        table_name: r.tableName,
        src_tier: r.srcTier,
        dst_tier: r.dstTier,
        state: r.state,
        throughput_mb: r.throughputMb,
        src_bytes: r.srcBytes,
        dst_bytes: r.dstBytes,
        started_at: r.startedAt,
      }));
    default:
      return null;
  }
}
