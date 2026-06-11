// MOCK: v2+ — replace with real Prometheus scrape endpoint when backend implements /metrics.

import type { MetricsResponse } from "@/types";

/**
 * A single metric data point with labels and value.
 */
export interface MetricSample {
  readonly name: string;
  readonly labels: Readonly<Record<string, string>>;
  readonly value: number;
  readonly timestamp: number; // unix ms
}

/**
 * Time-series snapshot for the query-performance focused dashboard.
 */
export interface MetricsSnapshot {
  /** Prometheus text exposition format (human-readable). */
  readonly prometheusText: string;
  /** Structured samples for chart rendering. */
  readonly samples: readonly MetricSample[];
}

// Deterministic 60-point time series for QPS (range 50–150).
const QPS_SERIES: readonly number[] = Array.from({ length: 60 }, (_, i) => {
  const base = 80;
  const cycle = Math.sin((i * Math.PI) / 12) * 30;
  const noise = ((i * 7 + i * i) % 20) - 10;
  return Math.max(50, Math.round(base + cycle + noise));
});

// Deterministic 60-point p95 latency series (range 10–80 ms).
const LATENCY_SERIES: readonly number[] = Array.from({ length: 60 }, (_, i) => {
  const base = 32;
  const cycle = Math.sin((i * Math.PI) / 8) * 20;
  const noise = ((i * 3 + i * i) % 15) - 7;
  return Math.max(10, Math.round(base + cycle + noise));
});

// Deterministic 60-point buffer pool hit ratio (range 86–98%).
const BUFFER_HIT_SERIES: readonly number[] = Array.from({ length: 60 }, (_, i) => {
  const base = 92;
  const noise = ((i * 5 + i) % 8);
  return Math.min(98, base + noise - 4);
});

// Deterministic 30-point compaction queue series.
const COMPACTION_SERIES: readonly number[] = [
  3, 4, 4, 3, 2, 2, 2, 3, 4, 4,
  3, 2, 2, 2, 2, 2, 2, 3, 3, 2,
  2, 2, 2, 2, 2, 2, 2, 2, 3, 2,
];

function buildPrometheusText(nowMs: number): string {
  const lines: string[] = [
    "# HELP ll_qps Queries per second",
    "# TYPE ll_qps gauge",
    ...QPS_SERIES.map((v, i) => `ll_qps{env="prod",cluster="acme-prod"} ${v} ${nowMs - i * 5_000}`),
    "",
    "# HELP ll_p95_latency_ms P95 query latency in milliseconds",
    "# TYPE ll_p95_latency_ms gauge",
    ...LATENCY_SERIES.map((v, i) => `ll_p95_latency_ms{env="prod",cluster="acme-prod"} ${v} ${nowMs - i * 5_000}`),
    "",
    "# HELP ll_buffer_pool_hit_ratio Buffer pool hit ratio",
    "# TYPE ll_buffer_pool_hit_ratio gauge",
    ...BUFFER_HIT_SERIES.map((v, i) => `ll_buffer_pool_hit_ratio{tier="L1"} ${v} ${nowMs - i * 5_000}`),
    "",
    "# HELP ll_storage_bytes Storage used in bytes per cluster",
    "# TYPE ll_storage_bytes gauge",
    `ll_storage_bytes{cluster="acme-prod"} 218000000 ${nowMs}`,
    `ll_storage_bytes{cluster="acme-staging"} 62000000 ${nowMs}`,
    `ll_storage_bytes{cluster="acme-eu-prod"} 180000000 ${nowMs}`,
    "",
    "# HELP ll_wal_fsync_p99 WAL fsync p99 latency ms",
    "# TYPE ll_wal_fsync_p99 gauge",
    `ll_wal_fsync_p99{cluster="acme-prod"} 3.2 ${nowMs}`,
    "",
    "# HELP ll_embedding_queue_depth Embedding queue depth per model",
    "# TYPE ll_embedding_queue_depth gauge",
    `ll_embedding_queue_depth{model="text-3-large"} 0 ${nowMs}`,
    `ll_embedding_queue_depth{model="text-3-small"} 412 ${nowMs}`,
    `ll_embedding_queue_depth{model="bge-large-en"} 0 ${nowMs}`,
  ];
  return lines.join("\n");
}

function buildSamples(nowMs: number): readonly MetricSample[] {
  const samples: MetricSample[] = [];
  for (let i = 0; i < QPS_SERIES.length; i++) {
    samples.push({
      name: "ll_qps",
      labels: { env: "prod", cluster: "acme-prod" },
      value: QPS_SERIES[i]!,
      timestamp: nowMs - (QPS_SERIES.length - 1 - i) * 5_000,
    });
  }
  return samples;
}

export const METRICS_DASHBOARD_LABELS: readonly string[] = [
  "Query performance",
  "Buffer pool & cache",
  "Compaction",
  "WAL & durability",
  "Memtable",
  "Storage",
  "Connections",
  "Embedding pipeline",
];

export const QPS_MOCK = QPS_SERIES;
export const LATENCY_MOCK = LATENCY_SERIES;
export const BUFFER_HIT_MOCK = BUFFER_HIT_SERIES;
export const COMPACTION_MOCK = COMPACTION_SERIES;

export function getMetrics(nowMs?: number): MetricsResponse {
  return buildPrometheusText(nowMs ?? Date.now());
}

export function getMetricsSnapshot(nowMs?: number): MetricsSnapshot {
  const ts = nowMs ?? Date.now();
  return {
    prometheusText: buildPrometheusText(ts),
    samples: buildSamples(ts),
  };
}

export function generateTimeSeries(
  length: number,
  base: number,
  amplitude: number,
  seed: number,
): readonly number[] {
  return Array.from({ length }, (_, i) => {
    const cycle = Math.sin(((i + seed) * Math.PI) / (length / 4)) * amplitude;
    const noise = ((i * 7 + i * i + seed) % (amplitude / 2)) - amplitude / 4;
    return Math.max(0, Math.round(base + cycle + noise));
  });
}
