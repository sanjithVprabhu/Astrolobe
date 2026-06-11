// MOCK: v2+ — replace with real API when backend implements metering & billing endpoints.

export interface BillingOverview {
  readonly monthToDate: number;
  readonly forecast: number;
  readonly contract: number;
  readonly currency: string;
  readonly period: string;
}

export interface ClusterCostRow {
  readonly cluster: string;
  readonly compute: string;
  readonly storage: string;
  readonly egress: string;
  readonly embedApi: string;
  readonly backup: string;
  readonly mtd: string;
}

export interface MeteredUnit {
  readonly label: string;
  readonly total: string;
  readonly note: string;
  readonly series: readonly number[];
}

export interface BillingData {
  readonly overview: BillingOverview;
  readonly clusterCosts: readonly ClusterCostRow[];
  readonly meteredUnits: readonly MeteredUnit[];
  readonly kpis: readonly {
    readonly label: string;
    readonly value: string;
    readonly unit: string;
    readonly delta: string;
    readonly tone: "up" | "down" | "neutral";
  }[];
}

// Deterministic 30-point spend series for the sparkline.
const SPEND_SERIES: readonly number[] = [
  22, 28, 26, 31, 34, 30, 35, 38, 36, 42,
  44, 48, 46, 52, 56, 58, 62, 64, 68, 72,
  70, 74, 78, 84, 86, 90, 88, 94, 96, 98,
];

export const BILLING_MOCK: BillingData = {
  overview: {
    monthToDate: 2840,
    forecast: 4180,
    contract: 5000,
    currency: "USD",
    period: "November 2026 · 9 days in",
  },
  kpis: [
    { label: "Queries · 30d", value: "48.2", unit: "M", delta: "+ 6% vs prev 30d", tone: "up" },
    { label: "Vector dist comp · 30d", value: "312", unit: "M", delta: "+ 22%", tone: "up" },
    { label: "Embedding API · 30d", value: "86", unit: "k calls", delta: "— $42 pass-through", tone: "neutral" },
  ],
  clusterCosts: [
    { cluster: "acme-prod",      compute: "$402", storage: "$93", egress: "$11", embedApi: "$8",  backup: "$32", mtd: "$546" },
    { cluster: "acme-staging",   compute: "$204", storage: "$22", egress: "$2",  embedApi: "$1",  backup: "$8",  mtd: "$237" },
    { cluster: "acme-eu-prod",   compute: "$402", storage: "$76", egress: "$14", embedApi: "$0",  backup: "$32", mtd: "$524" },
    { cluster: "acme-dev",       compute: "$0 (paused)", storage: "$2", egress: "$0", embedApi: "$0", backup: "$1", mtd: "$3" },
    { cluster: "embeddings-lab", compute: "$126", storage: "$8",  egress: "$1",  embedApi: "$30", backup: "$4",  mtd: "$169" },
    { cluster: "acme-sandbox",   compute: "$8",   storage: "$1",  egress: "$0",  embedApi: "$0",  backup: "$1",  mtd: "$10" },
  ],
  meteredUnits: [
    { label: "queries",                 total: "48.2M", note: "per 1k · $0.012",   series: SPEND_SERIES },
    { label: "vector distance comp.",   total: "312M",  note: "per 1M · $0.04",    series: SPEND_SERIES.map((v) => v * 1.6) },
    { label: "embedding API calls",     total: "86k",   note: "pass-through cost", series: SPEND_SERIES.map((v) => v * 0.4 + 10) },
    { label: "WAL bytes",              total: "12.4 GB", note: "included up to 50 GB", series: SPEND_SERIES.map((v) => v * 0.8) },
    { label: "storage GB-hours",        total: "3.42M", note: "per GB-h · $0.0002",  series: SPEND_SERIES.map((v) => v + 2) },
    { label: "egress · cross-region",   total: "0.84 GB", note: "per GB · $0.09",    series: SPEND_SERIES.map((v) => v * 0.2 + 5) },
  ],
};

export function getBilling(): BillingData {
  return BILLING_MOCK;
}
