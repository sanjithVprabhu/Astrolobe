// MOCK: v2+ — replace with real API when backend implements model registry (DDL catalog) endpoints.

export type ModelStatus = "active" | "deprecated";
export type DistanceMetric = "cosine" | "dot";

export interface ModelEntry {
  readonly name: string;
  readonly provider: string;
  readonly dim: number;
  readonly distance: DistanceMetric;
  readonly localOnly: boolean;
  readonly status: ModelStatus;
  readonly usedBy: string;
  readonly concurrency: string;
  readonly added: string; // ISO date string
}

export const MODELS_MOCK: readonly ModelEntry[] = [
  {
    name: "openai/text-3-large@v1",
    provider: "openai · api.openai.com",
    dim: 1536,
    distance: "cosine",
    localOnly: false,
    status: "active",
    usedBy: "12 cols",
    concurrency: "32 · 16/s",
    added: "2026-08-12",
  },
  {
    name: "openai/text-3-small@v1",
    provider: "openai · api.openai.com",
    dim: 512,
    distance: "cosine",
    localOnly: false,
    status: "active",
    usedBy: "84 cols",
    concurrency: "64 · 24/s",
    added: "2026-08-12",
  },
  {
    name: "local/bge-large-en@v1.5",
    provider: "local · onnx · gpu1.t4",
    dim: 1024,
    distance: "cosine",
    localOnly: true,
    status: "active",
    usedBy: "46 cols",
    concurrency: "8 · 240/s",
    added: "2026-09-02",
  },
  {
    name: "cohere/embed-v3@v1",
    provider: "cohere · api.cohere.com",
    dim: 1024,
    distance: "dot",
    localOnly: false,
    status: "active",
    usedBy: "0 cols",
    concurrency: "16 · 8/s",
    added: "2026-10-04",
  },
  {
    name: "openai/text-ada-002@v1",
    provider: "openai · api.openai.com",
    dim: 1536,
    distance: "cosine",
    localOnly: false,
    status: "deprecated",
    usedBy: "0 cols",
    concurrency: "—",
    added: "2026-04-18",
  },
  {
    name: "local/e5-base-v2@v1",
    provider: "local · onnx · cpu",
    dim: 768,
    distance: "cosine",
    localOnly: true,
    status: "deprecated",
    usedBy: "0 cols",
    concurrency: "—",
    added: "2026-03-22",
  },
];

export function getModels(): readonly ModelEntry[] {
  return MODELS_MOCK;
}
