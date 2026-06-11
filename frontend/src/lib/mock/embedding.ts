// MOCK: v2+ — replace with real API when backend implements embedding pipeline endpoints.

export interface EmbeddingModelCard {
  readonly name: string;
  readonly spec: string;
  readonly state: "active" | "migrating" | "deprecated";
  readonly queueDepth: string;
  readonly drainEta: string;
  readonly throughput: string;
  readonly latency: string;
  readonly errorRate: string;
  readonly cacheHit: string;
}

export interface EmbeddingJob {
  readonly jobId: string;
  readonly rowId: string;
  readonly column: string;
  readonly model: string;
  readonly status: "running" | "pending" | "completed" | "failed";
  readonly retryCount: number;
  readonly enqueued: string;
}

export interface EmbeddingErrorBucket {
  readonly label: string;
  readonly count: number;
  readonly example: string;
  readonly tone: "warn" | "success" | "critical";
}

export interface EmbeddingData {
  readonly models: readonly EmbeddingModelCard[];
  readonly jobs: readonly EmbeddingJob[];
  readonly errors: readonly EmbeddingErrorBucket[];
  readonly throughputSeries: readonly number[];
}

export const EMBEDDING_MOCK: EmbeddingData = {
  models: [
    {
      name: "openai/text-3-large@v1",
      spec: "1536d · cosine",
      state: "active",
      queueDepth: "0",
      drainEta: "—",
      throughput: "412 jobs/s",
      latency: "1.4s p99",
      errorRate: "0.0%",
      cacheHit: "94%",
    },
    {
      name: "openai/text-3-small@v1",
      spec: "512d · cosine",
      state: "migrating",
      queueDepth: "412",
      drainEta: "6 min",
      throughput: "210 jobs/s",
      latency: "0.8s p99",
      errorRate: "0.0%",
      cacheHit: "92%",
    },
    {
      name: "local/bge-large-en@v1.5",
      spec: "1024d · cosine",
      state: "active",
      queueDepth: "0",
      drainEta: "—",
      throughput: "2.1k jobs/s",
      latency: "48ms p99",
      errorRate: "0.0%",
      cacheHit: "88%",
    },
  ],
  jobs: [
    { jobId: "j_4a1882", rowId: "doc_8420", column: "body_embedding_v2", model: "text-3-small@v1", status: "running",   retryCount: 0, enqueued: "12s ago" },
    { jobId: "j_4a1881", rowId: "doc_8419", column: "body_embedding_v2", model: "text-3-small@v1", status: "pending",   retryCount: 0, enqueued: "12s ago" },
    { jobId: "j_4a1880", rowId: "doc_8418", column: "body_embedding_v2", model: "text-3-small@v1", status: "pending",   retryCount: 0, enqueued: "12s ago" },
    { jobId: "j_4a1879", rowId: "doc_8417", column: "body_embedding_v2", model: "text-3-small@v1", status: "completed", retryCount: 0, enqueued: "18s ago" },
    { jobId: "j_4a1812", rowId: "doc_8244", column: "body_embedding_v2", model: "text-3-small@v1", status: "failed",    retryCount: 3, enqueued: "4m ago" },
    { jobId: "j_4a1808", rowId: "doc_8231", column: "body_embedding_v2", model: "text-3-small@v1", status: "failed",    retryCount: 3, enqueued: "8m ago" },
    { jobId: "j_4a1802", rowId: "doc_8214", column: "body_embedding_v2", model: "text-3-small@v1", status: "completed", retryCount: 1, enqueued: "12m ago" },
    { jobId: "j_4a1781", rowId: "doc_8198", column: "body_embedding_v2", model: "text-3-small@v1", status: "completed", retryCount: 0, enqueued: "14m ago" },
  ],
  errors: [
    { label: "transient · should-retry exhausted", count: 2,  example: "text-3-small @ openai · rate-limited", tone: "warn" },
    { label: "persistent · 4xx / auth",            count: 0,  example: "—",                                     tone: "success" },
    { label: "hard · input too long",              count: 4,  example: "documents.body > 12k tokens",           tone: "critical" },
    { label: "hard · dimension mismatch",           count: 0,  example: "—",                                     tone: "success" },
  ],
  // Deterministic throughput sparkline (jobs/s over 1h).
  throughputSeries: [
    212, 318, 420, 510, 588, 612, 580, 524,
    488, 412, 380, 408, 442, 488, 520, 580,
    612, 624, 612, 588,
  ],
};

export function getEmbeddingData(): EmbeddingData {
  return EMBEDDING_MOCK;
}
