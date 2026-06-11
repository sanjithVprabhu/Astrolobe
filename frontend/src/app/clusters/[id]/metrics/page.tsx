/**
 * W7.3 · Metrics & dashboards — left rail of prebuilt dashboards
 * (Query Perf, Buffer Pool, Compaction, WAL, Memtable, Storage,
 * Connections, Embedding), 8-up KPI grid with sparklines on the
 * right, plus a metric explorer panel beneath.
 *
 * Active sidebar id: "metrics".
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { Sparkline, KPI, Ico } from "@/components/atoms";

const DASHBOARDS: ReadonlyArray<readonly [string, boolean]> = [
  ["Query performance", true],
  ["Buffer pool & cache", false],
  ["Compaction", false],
  ["WAL & durability", false],
  ["Memtable", false],
  ["Storage", false],
  ["Connections", false],
  ["Embedding pipeline", false],
];

interface MetricCard {
  readonly label: string;
  readonly value: string;
  readonly unit: string;
  readonly color: string;
  readonly data: readonly number[];
}

function lineSeries(length: number, seed: number): readonly number[] {
  return Array.from({ length }, (_, i) => {
    const cycle = Math.sin(((i + seed) * Math.PI) / (length / 4)) * 30;
    const noise = ((i * 7 + i * i + seed) % 20) - 10;
    return Math.max(0, Math.round(80 + cycle + noise));
  });
}

const METRICS: ReadonlyArray<MetricCard> = [
  {
    label: "QPS",
    value: "84",
    unit: "/s",
    color: "var(--as-accent)",
    data: lineSeries(60, 0),
  },
  {
    label: "p95 latency",
    value: "84",
    unit: "ms",
    color: "var(--as-modal-vector)",
    data: lineSeries(60, 1).map((v) => v * 2.5),
  },
  {
    label: "Buffer pool hit",
    value: "94",
    unit: "%",
    color: "var(--as-success)",
    data: lineSeries(60, 2).map((v) => 88 + (v % 8)),
  },
  {
    label: "WAL fsync · p99",
    value: "3.2",
    unit: "ms",
    color: "var(--as-modal-text)",
    data: lineSeries(60, 3).map((v) => 2 + (v % 4) / 2),
  },
  {
    label: "Compaction queue",
    value: "2",
    unit: "files",
    color: "var(--as-modal-graph)",
    data: [3, 4, 4, 3, 2, 2, 2, 3, 4, 4, 3, 2, 2, 2, 2, 2, 2, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2],
  },
  {
    label: "Memtable size",
    value: "41",
    unit: "MB",
    color: "var(--as-modal-relational)",
    data: lineSeries(60, 5).map((v) => 20 + v / 2),
  },
  {
    label: "Embedding queue",
    value: "0",
    unit: "jobs",
    color: "var(--as-text-secondary)",
    data: [12, 8, 4, 2, 1, 0, 0, 2, 4, 6, 8, 4, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    label: "Files per tier · L0/L1/L2",
    value: "4/8/12",
    unit: "",
    color: "var(--as-warn)",
    data: [2, 3, 3, 4, 4, 4, 5, 4, 4, 4, 4, 5, 5, 4, 4],
  },
];

const WINDOW_CHIPS = ["1h", "6h", "24h", "7d"] as const;

const RAIL_LABEL: React.CSSProperties = {
  padding: "0 10px 8px",
  color: "var(--as-text-tertiary)",
};

const RAIL_LABEL_SPACED: React.CSSProperties = {
  padding: "16px 10px 6px",
  color: "var(--as-text-tertiary)",
};

export default async function MetricsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  return (
    <ClusterShell active="metrics" crumbs={["acme-prod", "Metrics", "Query performance"]}>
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
          <div className="as-eyebrow">Prometheus scrape · 5s · 412 series</div>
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
            Metrics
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
            Prebuilt dashboards rendered natively. Export to Grafana for serious operators — that&apos;s the right answer for them.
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
          <button type="button" className="as-btn as-btn--secondary as-btn--sm">
            <Ico name="download" size={13} />
            Grafana JSON
          </button>
        </div>
      </div>

      {/* Body — sidebar + grid */}
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "200px 1fr",
          minHeight: 0,
        }}
      >
        <aside
          aria-label="Dashboard list"
          style={{
            borderRight: "1px solid var(--as-line)",
            padding: "14px 12px",
            overflow: "auto",
            background: "var(--as-bg)",
          }}
        >
          <div className="as-eyebrow" style={RAIL_LABEL}>
            Dashboards
          </div>
          {DASHBOARDS.map(([name, active]) => (
            <div
              key={name}
              style={{
                padding: "7px 10px",
                fontSize: 12.5,
                borderRadius: "var(--as-radius-sm)",
                background: active ? "var(--as-surface-2)" : "transparent",
                color: active ? "var(--as-text-primary)" : "var(--as-text-secondary)",
                cursor: "default",
              }}
            >
              {name}
            </div>
          ))}
          <div className="as-eyebrow" style={RAIL_LABEL_SPACED}>
            Custom · v2
          </div>
          <div
            style={{
              padding: "7px 10px",
              fontSize: 11,
              color: "var(--as-text-tertiary)",
            }}
          >
            Build dashboards →
          </div>
        </aside>

        <div
          style={{
            overflow: "auto",
            padding: "16px 28px",
            display: "flex",
            flexDirection: "column",
            gap: "var(--as-space-5)",
            minHeight: 0,
          }}
        >
          {/* 8-up grid: each tile = eyebrow label + value + sparkline */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: "var(--as-space-4)",
            }}
          >
            {METRICS.map((m) => (
              <div
                key={m.label}
                style={{
                  padding: "12px 14px",
                  border: "1px solid var(--as-line)",
                  borderRadius: "var(--as-radius-md)",
                  background: "var(--as-surface-1)",
                  minWidth: 0,
                }}
              >
                <div className="as-eyebrow" style={{ marginBottom: 4 }}>
                  {m.label}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "var(--as-space-2)",
                    marginBottom: "var(--as-space-3)",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--as-font-display)",
                      fontSize: 22,
                      fontWeight: "var(--as-weight-medium)",
                      color: "var(--as-text-primary)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {m.value}
                  </span>
                  {m.unit !== "" && (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: 10.5,
                        color: "var(--as-text-tertiary)",
                      }}
                    >
                      {m.unit}
                    </span>
                  )}
                </div>
                <Sparkline data={m.data} w={220} h={48} color={m.color} />
              </div>
            ))}
          </div>

          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Metric explorer</h3>
                <p className="as-card-subtitle">ad-hoc query against the live series</p>
              </div>
            </header>
            <div className="as-card-body">
              <div className="as-input" style={{ marginBottom: "var(--as-space-4)" }}>
                <span style={{ color: "var(--as-text-tertiary)" }}>
                  <Ico name="search" size={13} />
                </span>
                <input
                  defaultValue="ll_buffer_pool_hit_ratio{tier="
                  readOnly
                />
                <span className="as-input-affix">type to filter · 412 metrics</span>
              </div>
              <Sparkline
                data={lineSeries(120, 7).map((v) => 88 + (v % 10))}
                w={1080}
                h={72}
                color="var(--as-accent)"
              />
            </div>
          </section>
        </div>
      </div>
    </ClusterShell>
  );
}
