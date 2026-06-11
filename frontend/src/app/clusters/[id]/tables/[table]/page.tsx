"use client";

/**
 * W9.2 · Table detail
 *
 * Tab row (Overview · Indexes · Columns · RLS · Sample · Stats ·
 * Files). 5 KPIs (rows, files-per-tier, on-disk, embed queue,
 * recall). Columns table on the left; indexes (5) + per-file
 * recall MiniBars on the right.
 *
 * Active sidebar id: "databases" (cluster scope).
 *
 * Client Component — the Tabs atom needs `onChange` to switch
 * the active panel, which requires state. The static tab strip
 * from the spec is replaced by the shared `Tabs` atom so the
 * active state is interactive.
 */

import * as React from "react";
import { useState } from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import {
  KPI,
  DataTable,
  MiniBars,
  Tabs,
  Ico,
  PageHeader,
  type TabItem,
} from "@/components/atoms";

/* ---------------------------------------------------------------------
   Mock data
   ------------------------------------------------------------------- */

type ColumnRow = readonly [
  name: string,
  type: string,
  index: string,
  stats: string,
];

const COLUMNS: ReadonlyArray<ColumnRow> = [
  ["id",            "uuid · PK",                          "B-tree",                "distinct: 8,420 · null 0"],
  ["title",         "text",                                "FST + positions",       "distinct: 8,202 · avg 42 chars"],
  ["body",          "text",                                "FST · HNSW · positions","distinct: 8,418 · avg 1,840 chars"],
  ["body_embed",    "vector(1536) · EMBED FROM body",      "HNSW m=32 · int8",      "queue 0 · cache 94%"],
  ["body_embed_v2", "vector(512) · MIGRATION · in flight", "HNSW m=24 · int8",      "queue 412 · 76%"],
  ["author_node",   "ROW REF users.id",                    "CSR fwd + rev",         "1,402 distinct authors"],
  ["team",          "varchar(32)",                         "B-tree · zone-map",     "12 distinct"],
  ["tenant_id",     "varchar(32)",                         "B-tree · zone-map",     "8 distinct"],
  ["created_at",    "timestamptz",                         "B-tree · zone-map",     "min 2023-01-04 · max now"],
];

type IndexRow = readonly [name: string, mod: "vec" | "txt" | "gph" | "rel", sub: string, recall: number | null];

const INDEXES: ReadonlyArray<IndexRow> = [
  ["HNSW · body_embed",     "vec", "m=32 · ef_c=200 · int8 quant · 142 MB", 0.97],
  ["FST + posting · body",  "txt", "positions on · top-K aux",             null],
  ["FST + posting · title", "txt", "positions on",                          null],
  ["CSR · author_node",     "gph", "fwd + rev · bloom on rev",              null],
  ["B-tree · created_at",   "rel", "zone-map · partial: not null",          null],
] as const;

type RlsRow = readonly [policy: string, op: string, roles: string, predicate: string];

const POLICIES: ReadonlyArray<RlsRow> = [
  ["tenant_isolation",      "ALL",  "PUBLIC (EXCEPT ll_admin)", "tenant_id = current_setting('app.current_tenant_id')"],
  ["team_scope",            "SELECT", "analyst_ro",            "team = current_setting('app.current_team')"],
  ["author_read",           "SELECT", "PUBLIC",                "author_node = current_user_row()"],
];

type FileRow = readonly [id: string, tier: "L0" | "L1" | "L2", rows: string, size: string, recall: string];

const FILES: ReadonlyArray<FileRow> = [
  ["00001.vss", "L0", "1,420", "32 MB", "0.98"],
  ["00002.vss", "L0", "1,402", "31 MB", "0.97"],
  ["00003.vss", "L1", "1,210", "28 MB", "0.97"],
  ["00004.vss", "L1", "1,144", "27 MB", "0.96"],
  ["00005.vss", "L1", "1,098", "26 MB", "0.97"],
  ["00006.vss", "L1", "1,022", "25 MB", "0.97"],
  ["00007.vss", "L2", "842",   "21 MB", "0.96"],
  ["00008.vss", "L2", "820",   "20 MB", "0.95"],
];

type SampleRow = readonly [id: string, title: string, team: string, when: string];

const SAMPLE: ReadonlyArray<SampleRow> = [
  ["doc_8420", "Q4 close — exposure netting note",     "Finance", "2026-11-09"],
  ["doc_8419", "Counterparty risk approval memo",      "Finance", "2026-11-09"],
  ["doc_8414", "FX hedge restructuring brief",         "Finance", "2026-11-08"],
  ["doc_8389", "Daily exposure rollup · oct",          "Finance", "2026-11-07"],
  ["doc_8377", "Netting set boundaries Q3",            "Finance", "2026-11-06"],
  ["doc_8331", "Margin posting forecast Nov",          "Finance", "2026-11-05"],
];

type StatsRow = readonly [metric: string, value: string, sub: string];

const STATS: ReadonlyArray<StatsRow> = [
  ["rows",                "8,420",  "+ 312 / 24h"],
  ["distinct authors",    "1,402",  "stable"],
  ["p50 query latency",   "12 ms",  "vector k=10"],
  ["p95 query latency",   "84 ms",  "vector k=10"],
  ["p99 query latency",   "118 ms", "vector k=10"],
  ["text-match hit rate", "76%",    "BM25 · top-10"],
  ["edge hops avg",       "1.6",    "from author_node"],
  ["dead tuple ratio",    "0.4%",   "auto-vacuumed nightly"],
];

/* ---------------------------------------------------------------------
   Tabs
   ------------------------------------------------------------------- */

const TABS: ReadonlyArray<TabItem> = [
  { id: "overview", label: "Overview" },
  { id: "indexes",  label: "Indexes",     count: 5 },
  { id: "columns",  label: "Columns",     count: 9 },
  { id: "rls",      label: "RLS",         count: 3 },
  { id: "sample",   label: "Sample",      count: 6 },
  { id: "stats",    label: "Stats" },
  { id: "files",    label: "Files · 24" },
];

/* ---------------------------------------------------------------------
   Style fragments
   ------------------------------------------------------------------- */

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};
const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

function indexColor(idx: string): string {
  if (idx.includes("HNSW")) return "var(--as-modal-vector)";
  if (idx.includes("FST")) return "var(--as-modal-text)";
  if (idx.includes("CSR")) return "var(--as-modal-graph)";
  return "var(--as-modal-relational)";
}

function modLabel(m: IndexRow[1]): string {
  return m.toUpperCase();
}

/* ---------------------------------------------------------------------
   Page
   ------------------------------------------------------------------- */

export default function TableDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): React.ReactElement {
  // unwrap params (Next.js 16 hands us a Promise in the App Router)
  const { id: clusterId, table: tableParam } = React.use(params) as {
    id: string;
    table: string;
  };
  const clusterLabel = clusterId || "acme-prod";
  const tableName = tableParam || "documents";

  const [active, setActive] = useState<string>("overview");

  return (
    <ClusterShell
      active="databases"
      crumbs={[clusterLabel, "orders-prod", tableName]}
    >
      <PageHeader
        eyebrow="orders-prod.documents · last compacted 18m ago"
        title="documents"
        sub="One table, four modalities. Unified file format: HNSW pages, FST + posting lists, CSR adjacency, and column chunks coexist in single files."
        right={
          <>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="ext" size={13} /> Open in workbench
            </button>
            <button type="button" className="as-btn as-btn--secondary as-btn--sm">
              Schema diff
            </button>
            <button
              type="button"
              className="as-btn as-btn--ghost as-btn--icon as-btn--sm"
              aria-label="More actions"
            >
              <Ico name="more" size={14} />
            </button>
          </>
        }
      />

      <Tabs tabs={TABS} active={active} onChange={setActive} />

      <div
        style={{
          flex: 1,
          padding: "var(--as-space-6) var(--as-space-7)",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-6)",
          minHeight: 0,
        }}
      >
        {/* ---------- KPI row (always visible) ---------- */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, 1fr)",
            gap: "var(--as-space-4)",
          }}
        >
          <KPI label="rows"             value="8,420" delta="+ 312 / 24h" tone="up" />
          <KPI label="files · tiers"    value="24"    delta="L0:4 L1:8 L2:12" tone="neutral" />
          <KPI label="on disk"          value="218"   unit="MB" delta="embedding 71%" tone="neutral" />
          <KPI label="embed queue"      value="0"     unit="jobs" delta="caught up" tone="up" />
          <KPI label="recall · footer est" value="0.97" delta="median across files" tone="neutral" />
        </div>

        {/* ---------- Two-col body (per tab) ---------- */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: "var(--as-space-6)",
            flex: 1,
            minHeight: 0,
          }}
        >
          {/* Left card — content varies per tab */}
          {active === "overview" && (
            <CardL
              title="Columns"
              subtitle="9 columns · 5 indexed · 1 EMBED FROM"
              pad={false}
            >
              <ColumnsTable />
            </CardL>
          )}

          {active === "indexes" && (
            <CardL title="Indexes" subtitle="5 indexes across 4 modalities">
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--as-space-3)",
                }}
              >
                {INDEXES.map(([n, m, sub, recall], i) => (
                  <div
                    key={i}
                    style={{
                      padding: "var(--as-space-4) var(--as-space-5)",
                      border: "1px solid var(--as-line-faint)",
                      borderRadius: "var(--as-radius-sm)",
                      background: "var(--as-surface-2)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--as-space-3)",
                      }}
                    >
                      <span
                        className={`as-chip as-chip--${m}`}
                        style={{ fontSize: 9, padding: "0 5px", height: 14 }}
                      >
                        {modLabel(m)}
                      </span>
                      <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                        {n}
                      </span>
                      <span style={{ flex: 1 }} />
                      {recall != null && (
                        <span
                          style={{
                            ...monoSm,
                            color: "var(--as-text-secondary)",
                          }}
                        >
                          recall@10 {recall}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        ...monoSm,
                        color: "var(--as-text-tertiary)",
                        marginTop: 4,
                      }}
                    >
                      {sub}
                    </div>
                  </div>
                ))}
              </div>
            </CardL>
          )}

          {active === "columns" && (
            <CardL
              title="Columns"
              subtitle="9 columns · 5 indexed · 1 EMBED FROM"
              pad={false}
            >
              <ColumnsTable />
            </CardL>
          )}

          {active === "rls" && (
            <CardL title="Policies" subtitle="3 policies enforced on this table" pad={false}>
              <DataTable<RlsRow>
                cols={[
                  {
                    key: "policy",
                    label: "Policy",
                    width: "160px",
                    render: (r) => (
                      <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                        {r[0]}
                      </span>
                    ),
                  },
                  {
                    key: "op",
                    label: "Op",
                    width: "60px",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                        {r[1]}
                      </span>
                    ),
                  },
                  {
                    key: "roles",
                    label: "Roles",
                    width: "180px",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                        {r[2]}
                      </span>
                    ),
                  },
                  {
                    key: "predicate",
                    label: "Predicate",
                    width: "1fr",
                    render: (r) => (
                      <span
                        style={{
                          ...monoSm,
                          color: "var(--as-text-primary)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          display: "block",
                        }}
                      >
                        {r[3]}
                      </span>
                    ),
                  },
                ]}
                rows={POLICIES}
                rowKey={(r) => r[0]}
              />
            </CardL>
          )}

          {active === "sample" && (
            <CardL title="Sample rows" subtitle="top 6 by created_at desc" pad={false}>
              <DataTable<SampleRow>
                cols={[
                  {
                    key: "id",
                    label: "id",
                    width: "110px",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-accent)" }}>
                        {r[0]}
                      </span>
                    ),
                  },
                  {
                    key: "title",
                    label: "title",
                    width: "1fr",
                    render: (r) => (
                      <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                        {r[1]}
                      </span>
                    ),
                  },
                  {
                    key: "team",
                    label: "team",
                    width: "110px",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                        {r[2]}
                      </span>
                    ),
                  },
                  {
                    key: "when",
                    label: "created",
                    width: "120px",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                        {r[3]}
                      </span>
                    ),
                  },
                ]}
                rows={SAMPLE}
                rowKey={(r) => r[0]}
              />
            </CardL>
          )}

          {active === "stats" && (
            <CardL title="Stats" subtitle="last 24h · cluster-scoped">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "var(--as-space-5) var(--as-space-7)",
                }}
              >
                {STATS.map(([k, v, sub], i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                      paddingBottom: "var(--as-space-3)",
                      borderBottom: "1px solid var(--as-line-faint)",
                    }}
                  >
                    <span
                      className="as-eyebrow"
                      style={{ color: "var(--as-text-tertiary)" }}
                    >
                      {k}
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--as-font-display)",
                        fontSize: "var(--as-text-22)",
                        fontWeight: "var(--as-weight-medium)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {v}
                    </span>
                    <span
                      style={{
                        ...monoSm,
                        color: "var(--as-text-tertiary)",
                      }}
                    >
                      {sub}
                    </span>
                  </div>
                ))}
              </div>
            </CardL>
          )}

          {active === "files" && (
            <CardL
              title="Files · 24"
              subtitle="L0:4 · L1:8 · L2:12"
              pad={false}
            >
              <DataTable<FileRow>
                cols={[
                  {
                    key: "id",
                    label: "file",
                    width: "120px",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-text-primary)" }}>
                        {r[0]}
                      </span>
                    ),
                  },
                  {
                    key: "tier",
                    label: "tier",
                    width: "60px",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                        {r[1]}
                      </span>
                    ),
                  },
                  {
                    key: "rows",
                    label: "rows",
                    width: "80px",
                    align: "right",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                        {r[2]}
                      </span>
                    ),
                  },
                  {
                    key: "size",
                    label: "size",
                    width: "80px",
                    align: "right",
                    render: (r) => (
                      <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                        {r[3]}
                      </span>
                    ),
                  },
                  {
                    key: "recall",
                    label: "recall@10",
                    width: "100px",
                    align: "right",
                    render: (r) => (
                      <span
                        style={{
                          ...monoSm,
                          color: "var(--as-modal-vector)",
                        }}
                      >
                        {r[4]}
                      </span>
                    ),
                  },
                ]}
                rows={FILES}
                rowKey={(r) => r[0]}
                dense
              />
            </CardL>
          )}

          {/* Right rail — index list (always visible) + per-file recall */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--as-space-6)",
              minHeight: 0,
            }}
          >
            <CardL title="Indexes · 5">
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--as-space-3)",
                }}
              >
                {INDEXES.map(([n, m, sub, recall], i) => (
                  <div
                    key={i}
                    style={{
                      padding: "var(--as-space-4) var(--as-space-5)",
                      border: "1px solid var(--as-line-faint)",
                      borderRadius: "var(--as-radius-sm)",
                      background: "var(--as-surface-2)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--as-space-3)",
                      }}
                    >
                      <span
                        className={`as-chip as-chip--${m}`}
                        style={{ fontSize: 9, padding: "0 5px", height: 14 }}
                      >
                        {modLabel(m)}
                      </span>
                      <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                        {n}
                      </span>
                      <span style={{ flex: 1 }} />
                      {recall != null && (
                        <span
                          style={{
                            ...monoSm,
                            color: "var(--as-text-secondary)",
                          }}
                        >
                          recall@10 {recall}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        ...monoSm,
                        color: "var(--as-text-tertiary)",
                        marginTop: 4,
                      }}
                    >
                      {sub}
                    </div>
                  </div>
                ))}
              </div>
            </CardL>

            <CardL
              title="Per-file recall distribution"
              subtitle="from file footers · informs the cost model"
            >
              <MiniBars
                data={[0.94, 0.95, 0.96, 0.96, 0.97, 0.97, 0.98, 0.97, 0.96, 0.97, 0.98, 0.97].map(
                  (v) => v * 100,
                )}
                w={320}
                h={50}
                color="var(--as-modal-vector)"
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: "var(--as-font-mono)",
                  fontSize: 11,
                  color: "var(--as-text-tertiary)",
                  marginTop: 6,
                }}
              >
                <span>L0</span>
                <span>L1</span>
                <span>L2</span>
              </div>
            </CardL>
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}


/* ---------------------------------------------------------------------
   Shared sub-components
   ------------------------------------------------------------------- */

function CardL({
  title,
  subtitle,
  pad = true,
  children,
}: {
  title: string;
  subtitle?: string;
  pad?: boolean;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="as-card" style={{ overflow: "hidden" }}>
      <div className="as-card-head" style={{ alignItems: "center" }}>
        <div>
          <h3 className="as-card-title">{title}</h3>
          {subtitle != null && <div className="as-card-subtitle">{subtitle}</div>}
        </div>
      </div>
      {pad ? <div className="as-card-body">{children}</div> : children}
    </div>
  );
}

function ColumnsTable(): React.ReactElement {
  return (
    <DataTable<ColumnRow>
      cols={[
        {
          key: "name",
          label: "name",
          width: "minmax(120px, 1fr)",
          render: (r) => (
            <span style={{ ...mono, color: "var(--as-text-primary)" }}>
              {r[0]}
            </span>
          ),
        },
        {
          key: "type",
          label: "type",
          width: "minmax(180px, 1.4fr)",
          render: (r) => (
            <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
              {r[1]}
            </span>
          ),
        },
        {
          key: "index",
          label: "index",
          width: "minmax(150px, 1.2fr)",
          render: (r) => (
            <span style={{ ...monoSm, color: indexColor(r[2]) }}>{r[2]}</span>
          ),
        },
        {
          key: "stats",
          label: "stats",
          width: "minmax(160px, 1.4fr)",
          render: (r) => (
            <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
              {r[3]}
            </span>
          ),
        },
      ]}
      rows={COLUMNS}
      rowKey={(r) => r[0]}
    />
  );
}
