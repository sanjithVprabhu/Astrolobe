// MOCK: v2+ — replace with real API when backend implements cluster CRUD endpoints.

export interface Cluster {
  readonly name: string;
  readonly region: string;
  readonly shape: string;
  readonly state: "running" | "upgrading" | "paused" | "creating" | "deleting";
  readonly version: string;
  readonly p95LatencyMs: number | null;
  readonly qps: number | null;
  readonly storageMb: number;
  readonly env: "prod" | "staging" | "dev" | "lab";
  readonly costPerMonth: number;
}

export const CLUSTERS_MOCK: readonly Cluster[] = [
  {
    name: "acme-prod",
    region: "AWS us-west-2",
    shape: "Prod-M",
    state: "running",
    version: "v1.0.0",
    p95LatencyMs: 32,
    qps: 84,
    storageMb: 218,
    env: "prod",
    costPerMonth: 1340,
  },
  {
    name: "acme-staging",
    region: "AWS us-west-2",
    shape: "Prod-S",
    state: "running",
    version: "v1.0.0",
    p95LatencyMs: 41,
    qps: 12,
    storageMb: 62,
    env: "staging",
    costPerMonth: 680,
  },
  {
    name: "acme-eu-prod",
    region: "AWS eu-west-1",
    shape: "Prod-M",
    state: "upgrading",
    version: "v0.9.4→v1.0.0",
    p95LatencyMs: null,
    qps: null,
    storageMb: 180,
    env: "prod",
    costPerMonth: 1340,
  },
  {
    name: "acme-dev",
    region: "AWS us-east-1",
    shape: "Dev-S",
    state: "paused",
    version: "v1.0.0",
    p95LatencyMs: null,
    qps: null,
    storageMb: 14,
    env: "dev",
    costPerMonth: 92,
  },
  {
    name: "embeddings-lab",
    region: "GCP us-central1",
    shape: "Custom",
    state: "running",
    version: "v1.0.0",
    p95LatencyMs: 58,
    qps: 3,
    storageMb: 42,
    env: "lab",
    costPerMonth: 420,
  },
  {
    name: "acme-sandbox",
    region: "AWS us-west-2",
    shape: "Dev-XS",
    state: "running",
    version: "v1.0.0",
    p95LatencyMs: 62,
    qps: 1,
    storageMb: 8,
    env: "dev",
    costPerMonth: 28,
  },
];

export function getClusters(): readonly Cluster[] {
  return CLUSTERS_MOCK;
}
