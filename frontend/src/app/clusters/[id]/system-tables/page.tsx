/**
 * W7.5 · System tables explorer — left rail of every `_system.*`
 * table with a one-line purpose, right side: chosen table's
 * sample SQL plus a DataTable preview.
 *
 * Active sidebar id: "system-tables".
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { DataTable, type DataTableColumn } from "@/components/atoms/DataTable";
import { Ico } from "@/components/atoms/Ico";
import {
  SYSTEM_TABLES,
  COMPACTIONS_MOCK,
  type SystemTableDescriptor,
} from "@/lib/mock/system-tables";

const TABLES_RAIL: ReadonlyArray<readonly [string, boolean]> = [
  ["compactions", true],
  ["embedding_jobs", false],
  ["model_registry", false],
  ["query_stats", false],
  ["recent_queries", false],
  ["wal_status", false],
  ["buffer_pool_stats", false],
  ["connections", false],
  ["locks", false],
  ["transactions", false],
  ["files", false],
  ["zone_maps", false],
  ["bloom_filters", false],
  ["tables", false],
  ["columns", false],
  ["indexes", false],
];

function purposeFor(name: string): string {
  const t: SystemTableDescriptor | undefined = SYSTEM_TABLES.find(
    (x) => x.name === name,
  );
  return t?.purpose ?? "";
}

interface CompactionDisplayRow {
  readonly id: string;
  readonly table_name: string;
  readonly src_tier: string;
  readonly dst_tier: string;
  readonly state: string;
  readonly throughput_mb: string;
  readonly src_bytes: string;
  readonly dst_bytes: string;
  readonly started_at: string;
}

const COMPACTION_ROWS: ReadonlyArray<CompactionDisplayRow> = COMPACTIONS_MOCK.map(
  (r) => ({
    id: r.id,
    table_name: r.tableName,
    src_tier: r.srcTier,
    dst_tier: r.dstTier,
    state: r.state,
    throughput_mb: r.throughputMb,
    src_bytes: r.srcBytes,
    dst_bytes: r.dstBytes,
    started_at: r.startedAt,
  }),
);

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

function stateColor(state: string): string {
  if (state === "running") return "var(--as-warn)";
  if (state === "done") return "var(--as-success)";
  if (state === "failed") return "var(--as-critical)";
  return "var(--as-text-secondary)";
}

const COLS: ReadonlyArray<DataTableColumn<CompactionDisplayRow>> = [
  { key: "id", label: "id", width: "90px", render: (r) => <span style={{ ...mono, color: "var(--as-accent)" }}>{r.id}</span> },
  { key: "table_name", label: "table_name", render: (r) => <span style={{ ...mono, color: "var(--as-text-secondary)" }}>{r.table_name}</span> },
  { key: "src_tier", label: "src_tier", width: "70px", render: (r) => <span style={mono}>{r.src_tier}</span> },
  { key: "dst_tier", label: "dst_tier", width: "70px", render: (r) => <span style={mono}>{r.dst_tier}</span> },
  {
    key: "state",
    label: "state",
    width: "90px",
    render: (r) => (
      <span style={{ ...mono, color: stateColor(r.state) }}>{r.state}</span>
    ),
  },
  { key: "throughput_mb", label: "throughput_mb", width: "110px", render: (r) => <span style={{ ...mono, color: "var(--as-text-primary)" }}>{r.throughput_mb}</span> },
  { key: "src_bytes", label: "src_bytes", width: "90px", render: (r) => <span style={mono}>{r.src_bytes}</span> },
  { key: "dst_bytes", label: "dst_bytes", width: "90px", render: (r) => <span style={mono}>{r.dst_bytes}</span> },
  { key: "started_at", label: "started_at", width: "92px", render: (r) => <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>{r.started_at}</span> },
];

const RAIL_EYEBROW: React.CSSProperties = {
  padding: "0 8px 8px",
  color: "var(--as-text-tertiary)",
};

export default async function SystemTablesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  return (
    <ClusterShell
      active="system-tables"
      crumbs={["acme-prod", "_system.*", "_system.compactions"]}
    >
      {/* PageHeader */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "var(--as-space-5)",
          padding: "var(--as-space-5) var(--as-space-7)",
          borderBottom: "1px solid var(--as-line-faint)",
          minWidth: 0,
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="as-eyebrow">_system schema · 28 tables · queryable like any other table</div>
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
            System tables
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
            Everything observable is queryable. The console is just a view; the engine is the source of truth.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--as-space-3)", flex: "0 0 auto" }}>
          <button type="button" className="as-btn as-btn--secondary as-btn--sm">
            <Ico name="ext" size={13} />
            Open in workbench
          </button>
        </div>
      </div>

      {/* Body — left rail + right pane */}
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "260px 1fr",
          minHeight: 0,
        }}
      >
        <aside
          aria-label="System tables"
          style={{
            borderRight: "1px solid var(--as-line)",
            padding: "14px 12px",
            overflow: "auto",
            background: "var(--as-bg)",
          }}
        >
          <div className="as-input as-input--sm" style={{ marginBottom: "var(--as-space-4)" }}>
            <span style={{ color: "var(--as-text-tertiary)" }}>
              <Ico name="search" size={13} />
            </span>
            <input placeholder="filter…" readOnly />
          </div>
          {TABLES_RAIL.map(([name, active]) => {
            const purpose = purposeFor(name);
            return (
              <div
                key={name}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: "6px 10px",
                  borderRadius: "var(--as-radius-sm)",
                  background: active ? "var(--as-surface-2)" : "transparent",
                  color: active ? "var(--as-text-primary)" : "var(--as-text-secondary)",
                  cursor: "default",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 12,
                  }}
                >
                  _system.{name}
                </span>
                <span
                  style={{
                    fontSize: 10.5,
                    color: "var(--as-text-tertiary)",
                    marginTop: 1,
                  }}
                >
                  {purpose}
                </span>
              </div>
            );
          })}
        </aside>

        <div
          style={{
            overflow: "auto",
            padding: "16px 28px",
            display: "flex",
            flexDirection: "column",
            gap: "var(--as-space-4)",
            minHeight: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "var(--as-space-3)",
              marginBottom: 4,
            }}
          >
            <h2
              style={{
                margin: 0,
                fontFamily: "var(--as-font-mono)",
                fontSize: 20,
                fontWeight: "var(--as-weight-medium)",
                color: "var(--as-text-primary)",
              }}
            >
              _system.compactions
            </h2>
            <span className="as-chip">28 rows</span>
            <span style={{ flex: 1 }} />
            <span className="as-eyebrow" style={RAIL_EYEBROW}>
              refreshed 4s ago
            </span>
          </div>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: 12.5,
              color: "var(--as-text-secondary)",
              lineHeight: 1.55,
              maxWidth: 760,
            }}
          >
            Ongoing and recently completed compactions.{" "}
            <span style={{ fontFamily: "var(--as-font-mono)" }}>
              state ∈ pending · running · done · failed
            </span>
            . Tiered compaction has higher read amplification for lower write amplification — fine on HNSW-heavy workloads.
          </p>

          <div
            className="as-block-code"
            style={{ padding: "10px 14px", fontSize: 11.5, marginBottom: "var(--as-space-2)" }}
          >
            <pre style={{ margin: 0 }}>
              <span className="as-tk-com">{`-- sample query`}</span>
              {"\n"}
              <span className="as-tk-kw">SELECT</span>{" "}
              id, table_name, src_tier, dst_tier, state, throughput_mb, started_at{"\n"}
              <span className="as-tk-kw">FROM</span> _system.compactions{"\n"}
              <span className="as-tk-kw">WHERE</span> state ={" "}
              <span className="as-tk-str">&apos;running&apos;</span>{" "}
              <span className="as-tk-kw">OR</span> started_at &gt; now() -{" "}
              <span className="as-tk-fn">interval</span>{" "}
              <span className="as-tk-str">&apos;1h&apos;</span>
              {"\n"}
              <span className="as-tk-kw">ORDER BY</span> started_at{" "}
              <span className="as-tk-kw">DESC</span>;
            </pre>
          </div>

          <DataTable<CompactionDisplayRow>
            cols={COLS}
            rows={COMPACTION_ROWS}
            rowKey={(r) => r.id}
            caption="_system.compactions"
          />
        </div>
      </div>
    </ClusterShell>
  );
}
