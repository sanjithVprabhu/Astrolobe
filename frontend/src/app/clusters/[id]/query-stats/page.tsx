/**
 * W7.1 · Query statistics — `pg_stat_statements`-style table
 * backed by `_system.query_stats`. Every column traces to a system
 * table; sorting / filtering is local to the page (mock data only).
 *
 * Active sidebar item: "query-stats".
 * Crumbs: ["acme-prod", "Query stats"].
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { DataTable, type DataTableColumn } from "@/components/atoms/DataTable";
import { Ico } from "@/components/atoms/Ico";

interface QueryStatRow {
  readonly hash: string;
  readonly sample: string;
  readonly count: number;
  readonly countLabel: string;
  readonly totalLabel: string;
  readonly meanMs: number;
  readonly p95Label: string;
  readonly p99Label: string;
  readonly rowsLabel: string;
  readonly errors: number;
  readonly lastSeen: string;
}

const QUERY_STATS_MOCK: readonly QueryStatRow[] = [
  {
    hash: "q_8a3f12",
    sample:
      "WITH ranked AS (SELECT id, body <-> EMBED($1) AS dist, ts_rank(body, $1) AS fts, author_node FROM documents WHERE created_at > now() - interval $3)",
    count: 12481,
    countLabel: "12,481",
    totalLabel: "642 s",
    meanMs: 51,
    p95Label: "212 ms",
    p99Label: "488 ms",
    rowsLabel: "124k",
    errors: 0,
    lastSeen: "6m ago",
  },
  {
    hash: "q_d1ee44",
    sample:
      "SELECT u.id, COUNT(*) FROM users u JOIN PATH (u -[author]-> document) a ON a.id = u.doc GROUP BY u.id HAVING COUNT(*) > $1",
    count: 8210,
    countLabel: "8,210",
    totalLabel: "402 s",
    meanMs: 49,
    p95Label: "188 ms",
    p99Label: "420 ms",
    rowsLabel: "82k",
    errors: 2,
    lastSeen: "18m ago",
  },
  {
    hash: "q_2bc903",
    sample:
      "SELECT * FROM documents WHERE title MATCH $1 ORDER BY ts_rank(body, $1) DESC LIMIT 50",
    count: 6820,
    countLabel: "6,820",
    totalLabel: "194 s",
    meanMs: 28,
    p95Label: "94 ms",
    p99Label: "212 ms",
    rowsLabel: "68k",
    errors: 0,
    lastSeen: "44m ago",
  },
  {
    hash: "q_a1109b",
    sample:
      "EXPLAIN ANALYZE SELECT id, body FROM documents WHERE team = $1 AND body_embedding <-> EMBED($2) < 0.3",
    count: 14,
    countLabel: "14",
    totalLabel: "62 s",
    meanMs: 4428,
    p95Label: "—",
    p99Label: "—",
    rowsLabel: "1",
    errors: 0,
    lastSeen: "52m ago",
  },
  {
    hash: "q_44b29e",
    sample:
      "INSERT INTO documents (id, title, body, embedding) VALUES ($1, $2, $3, EMBED($4))",
    count: 32400,
    countLabel: "32,400",
    totalLabel: "186 s",
    meanMs: 5.7,
    p95Label: "12 ms",
    p99Label: "31 ms",
    rowsLabel: "32k",
    errors: 12,
    lastSeen: "now",
  },
  {
    hash: "q_7c0102",
    sample:
      "SELECT id, title FROM documents WHERE created_at > $1 ORDER BY created_at DESC LIMIT 50",
    count: 21209,
    countLabel: "21,209",
    totalLabel: "84 s",
    meanMs: 4.0,
    p95Label: "10 ms",
    p99Label: "22 ms",
    rowsLabel: "≥ 50",
    errors: 0,
    lastSeen: "1m ago",
  },
  {
    hash: "q_55ee0f",
    sample: "UPDATE documents SET title = $1 WHERE id = $2",
    count: 1940,
    countLabel: "1,940",
    totalLabel: "12 s",
    meanMs: 6.2,
    p95Label: "14 ms",
    p99Label: "28 ms",
    rowsLabel: "1",
    errors: 1,
    lastSeen: "9m ago",
  },
  {
    hash: "q_22fa11",
    sample: "SELECT * FROM _system.compactions WHERE state = 'running'",
    count: 2140,
    countLabel: "2,140",
    totalLabel: "9 s",
    meanMs: 4.2,
    p95Label: "8 ms",
    p99Label: "16 ms",
    rowsLabel: "≤ 4",
    errors: 0,
    lastSeen: "now",
  },
];

function parseMs(label: string): number {
  const match = label.match(/^([\d.]+)\s*(ms|s)?$/);
  if (!match) return 0;
  const num = Number(match[1]);
  const unit = match[2] ?? "ms";
  return unit === "s" ? num * 1000 : num;
}

const monoCell: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
  color: "var(--as-text-primary)",
};

const monoSecondary: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
  color: "var(--as-text-secondary)",
};

const monoTertiary: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
  color: "var(--as-text-tertiary)",
};

const COLS: ReadonlyArray<DataTableColumn<QueryStatRow>> = [
  {
    key: "hash",
    label: "Hash",
    width: "110px",
    render: (r) => (
      <span
        style={{
          ...monoCell,
          color: "var(--as-accent)",
        }}
      >
        {r.hash}
      </span>
    ),
  },
  {
    key: "sample",
    label: "Sample (truncated)",
    width: "minmax(280px, 1fr)",
    render: (r) => (
      <span
        style={{
          ...monoSecondary,
          display: "block",
          maxWidth: 480,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
        title={r.sample}
      >
        {r.sample}
      </span>
    ),
  },
  {
    key: "count",
    label: "Count",
    align: "right",
    width: "92px",
    render: (r) => <span style={monoCell}>{r.countLabel}</span>,
  },
  {
    key: "total",
    label: "Total",
    align: "right",
    width: "80px",
    render: (r) => <span style={monoCell}>{r.totalLabel}</span>,
  },
  {
    key: "mean",
    label: "Mean",
    align: "right",
    width: "80px",
    render: (r) => (
      <span style={monoCell}>
        {r.meanMs < 10 ? r.meanMs.toFixed(1) : Math.round(r.meanMs)} ms
      </span>
    ),
  },
  {
    key: "p95",
    label: "p95",
    align: "right",
    width: "84px",
    render: (r) => {
      const ms = parseMs(r.p95Label);
      const color = ms > 200 ? "var(--as-warn)" : "var(--as-text-primary)";
      return <span style={{ ...monoCell, color }}>{r.p95Label}</span>;
    },
  },
  {
    key: "p99",
    label: "p99",
    align: "right",
    width: "84px",
    render: (r) => {
      const ms = parseMs(r.p99Label);
      const color = ms > 300 ? "var(--as-warn)" : "var(--as-text-primary)";
      return <span style={{ ...monoCell, color }}>{r.p99Label}</span>;
    },
  },
  {
    key: "rows",
    label: "Rows",
    align: "right",
    width: "80px",
    render: (r) => <span style={monoSecondary}>{r.rowsLabel}</span>,
  },
  {
    key: "errors",
    label: "Errors",
    align: "right",
    width: "80px",
    render: (r) => (
      <span
        style={{
          ...monoCell,
          color: r.errors === 0 ? "var(--as-text-tertiary)" : "var(--as-critical)",
        }}
      >
        {r.errors}
      </span>
    ),
  },
  {
    key: "lastSeen",
    label: "Last seen",
    align: "right",
    width: "96px",
    render: (r) => <span style={monoTertiary}>{r.lastSeen}</span>,
  },
];

const WINDOW_CHIPS = ["1h", "24h", "7d", "30d"] as const;

export default async function QueryStatsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  // Cluster id is unused for mock data, but the route is dynamic and we
  // acknowledge the param so `noUnusedParameters` stays clean.
  await params;
  return (
    <ClusterShell active="query-stats" crumbs={["acme-prod", "Query stats"]}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--as-space-5)",
          padding: "var(--as-space-5) var(--as-space-7) var(--as-space-3)",
          borderBottom: "1px solid var(--as-line-faint)",
          minWidth: 0,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div className="as-eyebrow">
            _system.query_stats · last 24h · 4,212 unique hashes
          </div>
          <h1
            style={{
              margin: "var(--as-space-1) 0 0",
              fontFamily: "var(--as-font-display)",
              fontSize: 26,
              fontWeight: "var(--as-weight-medium)",
              letterSpacing: "-0.012em",
              lineHeight: "var(--as-leading-snug)",
              color: "var(--as-text-primary)",
            }}
          >
            Query statistics
          </h1>
          <p
            style={{
              margin: "var(--as-space-2) 0 0",
              fontSize: "var(--as-text-13)",
              lineHeight: "var(--as-leading-body)",
              color: "var(--as-text-secondary)",
              maxWidth: 760,
            }}
          >
            LL&apos;s pg_stat_statements. Sortable by total time, count, p99, errors — every cell traces to a system table.
          </p>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--as-space-3)",
            flex: "0 0 auto",
          }}
        >
          <div className="as-status-strip" role="group" aria-label="Time window">
            {WINDOW_CHIPS.map((label, i) => (
              <span
                key={label}
                className={`as-chip ${i === 1 ? "as-chip--accent" : ""}`}
              >
                {label}
              </span>
            ))}
          </div>
          <button
            type="button"
            className="as-btn as-btn--secondary as-btn--sm"
          >
            <Ico name="download" size={13} />
            Export
          </button>
        </div>
      </div>

      <div style={{ flex: 1, padding: "var(--as-space-5) var(--as-space-7) var(--as-space-7)", overflow: "auto", minHeight: 0 }}>
        <DataTable<QueryStatRow>
          cols={COLS}
          rows={QUERY_STATS_MOCK}
          dense={false}
          rowKey={(r) => r.hash}
          caption="_system.query_stats"
        />
      </div>
    </ClusterShell>
  );
}
