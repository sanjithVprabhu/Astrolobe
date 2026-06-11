// MOCK: v2+ — replace with real API when backend implements configuration editor endpoints.

export type ConfigCategory = "storage" | "query" | "embedding" | "security" | "observability" | "wire";

export interface ConfigParameter {
  readonly setting: string;
  readonly effective: string;
  readonly provenance: string;
  readonly defaultValue: string;
  readonly restartRequired: boolean;
  readonly status: string;
}

function param(
  setting: string,
  effective: string,
  provenance: string,
  defaultValue: string,
  restartRequired: boolean,
  status: string,
): ConfigParameter {
  return { setting, effective, provenance, defaultValue, restartRequired, status };
}

export const CONFIG_PARAMS: readonly ConfigParameter[] = [
  param("storage.compaction.tier_ratio",       "4",        "default · 4",            "4",        false, "—"),
  param("query.work_mem",                      "256 MB",   "set by ravi · 6h",       "128 MB",   false, "session"),
  param("query.max_parallel_workers",          "8",        "default · 8",            "8",        false, "—"),
  param("embedding.default_concurrency",       "32",       "ll.conf · 32",           "16",       false, "—"),
  param("embedding.cache_size",                "2048 MB",  "ll.conf · 2048MB",       "1024 MB",  false, "—"),
  param("wire.max_connections",                "1500",     "set by ravi · 12m",      "1000",     true,  "restart-required · queued"),
  param("security.tls.min_version",            "1.3",      "ll.conf · 1.3",          "1.2",      false, "—"),
  param("security.api_key.bits",               "256",      "default · 256",          "256",      false, "—"),
  param("observability.slow_query_threshold",  "1000 ms",  "default · 1000 ms",      "1000 ms",  false, "—"),
  param("observability.trace_sample_rate",     "0.01",     "ll.conf · 0.01",         "0.005",    false, "—"),
  param("storage.wal.fsync_interval",           "100 µs",  "default · 100 µs",       "100 µs",   false, "—"),
  param("storage.wal.segment_size",            "64 MB",    "default · 64 MB",        "64 MB",    true,  "—"),
  param("query.default_k",                     "10",       "default · 10",           "10",       false, "—"),
  param("query.cache_plan",                    "true",     "default · true",         "true",     false, "—"),
  param("embedding.batch_size",                "96",       "ll.conf · 96",           "64",       false, "—"),
  param("embedding.timeout_ms",                "5000",     "ll.conf · 5000",         "5000",     false, "—"),
  param("security.mfa.required",               "false",    "default · false",        "false",    false, "—"),
  param("security.session.max_age_hours",      "720",      "set by maya · 14d",      "168",      false, "—"),
];

export const CONFIG_CATEGORIES: readonly { label: string; category: ConfigCategory }[] = [
  { label: "storage",      category: "storage" },
  { label: "query",        category: "query" },
  { label: "embedding",    category: "embedding" },
  { label: "security",     category: "security" },
  { label: "observability", category: "observability" },
  { label: "wire",         category: "wire" },
];

export function getConfig(): readonly ConfigParameter[] {
  return CONFIG_PARAMS;
}

export function getConfigByCategory(category: ConfigCategory): readonly ConfigParameter[] {
  const prefix = category.replace("embedding", "embedding.").replace("observability", "observability.");
  return CONFIG_PARAMS.filter((p) => p.setting.startsWith(category));
}
