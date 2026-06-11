/**
 * W7.8 · Embedding migration — in-flight migration card with a
 * 32px display progress count, dual-read window guidance,
 * source-write doubling cost, throughput MiniBars on the right.
 * History table beneath shows completed + aborted migrations
 * from the last 90 days.
 *
 * Active sidebar id: "embedding-migration" (matches ClusterShell's
 * nav item id "embedding-migration").
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { DataTable, type DataTableColumn } from "@/components/atoms/DataTable";
import MiniBars from "@/components/atoms/MiniBars";
import { Ico } from "@/components/atoms/Ico";

const IN_FLIGHT: ReadonlyArray<readonly [string, string]> = [
  ["Source", "text-3-small@v1 · 512d"],
  ["Target", "text-3-large@v1 · 1536d · index size will ~3× source"],
  ["Mode", "deferred · backfill priority high (workers prioritized)"],
  ["Throughput", "210 jobs/s · 6 workers"],
  ["Errors so far", "0 transient · 0 hard"],
  ["Source-write doubling", "84 doubles in last hour · ~ $0.42 in API cost"],
  ["Started by", "sasha · approved via HITL queue"],
];

interface HistoryRow {
  readonly column: string;
  readonly fromTo: string;
  readonly status: "completed" | "aborted";
  readonly started: string;
  readonly elapsed: string;
  readonly by: string;
}

const HISTORY_MOCK: ReadonlyArray<HistoryRow> = [
  {
    column: "memos.body_embedding",
    fromTo: "ada-002 → text-3-large",
    status: "completed",
    started: "2026-10-18",
    elapsed: "12d 4h",
    by: "sasha",
  },
  {
    column: "tickets.summary_embedding",
    fromTo: "ada-002 → text-3-large",
    status: "completed",
    started: "2026-10-04",
    elapsed: "8d 22h",
    by: "ravi",
  },
  {
    column: "contracts.clause_embedding",
    fromTo: "local/e5-base → bge-large",
    status: "completed",
    started: "2026-09-18",
    elapsed: "2d 4h",
    by: "devon",
  },
  {
    column: "legacy.title_embedding",
    fromTo: "ada-002 → text-3-small",
    status: "aborted",
    started: "2026-09-02",
    elapsed: "2h 12m",
    by: "sasha",
  },
];

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

const HISTORY_COLS: ReadonlyArray<DataTableColumn<HistoryRow>> = [
  {
    key: "column",
    label: "Column",
    render: (r) => <span style={{ ...mono, fontSize: 11.5 }}>{r.column}</span>,
  },
  {
    key: "fromTo",
    label: "From → to",
    render: (r) => (
      <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
        {r.fromTo}
      </span>
    ),
  },
  {
    key: "status",
    label: "Status",
    width: "120px",
    render: (r) => (
      <span
        className={
          r.status === "completed"
            ? "as-chip as-chip--success"
            : "as-chip as-chip--critical"
        }
      >
        {r.status}
      </span>
    ),
  },
  {
    key: "started",
    label: "Started",
    width: "120px",
    render: (r) => (
      <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>
        {r.started}
      </span>
    ),
  },
  {
    key: "elapsed",
    label: "Elapsed",
    width: "100px",
    render: (r) => <span style={mono}>{r.elapsed}</span>,
  },
  {
    key: "by",
    label: "By",
    width: "100px",
    render: (r) => (
      <span style={{ fontSize: 12, color: "var(--as-text-primary)" }}>{r.by}</span>
    ),
  },
];

export default async function EmbeddingMigrationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  return (
    <ClusterShell
      active="embedding-migration"
      crumbs={["acme-prod", "Embedding migration"]}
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
          <div className="as-eyebrow">dual-read · spec part XIII · the system-owned promise</div>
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
            Embedding migration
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
            Add a target column, backfill, dual-read until equivalent, drop the source. The system handles double-embedding on writes.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--as-space-3)", flex: "0 0 auto" }}>
          <button type="button" className="as-btn as-btn--primary as-btn--sm">
            <Ico name="plus" size={13} />
            Start migration
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          padding: "16px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-5)",
          minHeight: 0,
        }}
      >
        {/* In-flight migration card */}
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">
                In-flight · documents.body_embedding
              </h3>
              <p className="as-card-subtitle">
                text-3-small@v1 → text-3-large@v1 · started 2h 12m ago
              </p>
            </div>
          </header>
          <div className="as-card-body">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.4fr 1fr",
                gap: "var(--as-space-5)",
              }}
            >
              <div>
                {/* Big progress */}
                <div style={{ marginBottom: "var(--as-space-4)" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--as-font-display)",
                        fontSize: 32,
                        fontWeight: "var(--as-weight-medium)",
                        letterSpacing: "-0.018em",
                        color: "var(--as-text-primary)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      6,420{" "}
                      <span
                        style={{
                          fontFamily: "var(--as-font-mono)",
                          fontSize: 13,
                          color: "var(--as-text-tertiary)",
                        }}
                      >
                        / 8,420 rows
                      </span>
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: 13,
                        color: "var(--as-text-secondary)",
                      }}
                    >
                      76% · ETA 38 min
                    </span>
                  </div>
                  <div
                    style={{
                      height: 6,
                      background: "var(--as-line-faint)",
                      borderRadius: 3,
                      overflow: "hidden",
                      marginTop: "var(--as-space-2)",
                    }}
                  >
                    <div
                      style={{
                        width: "76%",
                        height: "100%",
                        background: "var(--as-accent)",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "auto 1fr",
                    columnGap: "var(--as-space-4)",
                    rowGap: "6px",
                    fontSize: 12.5,
                    alignItems: "baseline",
                  }}
                >
                  {IN_FLIGHT.map(([k, v]) => (
                    <React.Fragment key={k}>
                      <span
                        style={{
                          ...mono,
                          fontSize: 10.5,
                          color: "var(--as-text-tertiary)",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                        }}
                      >
                        {k}
                      </span>
                      <span
                        style={{
                          ...mono,
                          fontSize: 11.5,
                          color: "var(--as-text-secondary)",
                        }}
                      >
                        {v}
                      </span>
                    </React.Fragment>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "var(--as-space-2)",
                    marginTop: "var(--as-space-5)",
                    paddingTop: "var(--as-space-4)",
                    borderTop: "1px solid var(--as-line-faint)",
                  }}
                >
                  <button type="button" className="as-btn as-btn--ghost as-btn--sm">
                    Pause
                  </button>
                  <button type="button" className="as-btn as-btn--ghost as-btn--sm">
                    Accelerate (+ workers)
                  </button>
                  <span style={{ flex: 1 }} />
                  <button
                    type="button"
                    className="as-btn as-btn--destructive as-btn--sm"
                  >
                    Abort · drop v2 column
                  </button>
                  <button
                    type="button"
                    className="as-btn as-btn--primary as-btn--sm"
                    disabled
                    aria-disabled="true"
                    style={{ opacity: 0.4 }}
                  >
                    Complete · drop v1
                  </button>
                </div>
              </div>

              <div
                style={{
                  padding: "var(--as-space-4)",
                  border: "1px solid var(--as-line-faint)",
                  borderRadius: "var(--as-radius-md)",
                  background: "var(--as-surface-2)",
                }}
              >
                <div
                  className="as-eyebrow"
                  style={{ marginBottom: "var(--as-space-2)" }}
                >
                  Backfill progress · 24h
                </div>
                <MiniBars
                  data={[80, 120, 180, 210, 220, 240, 260, 260, 250, 240, 220, 220, 210, 210]}
                  w={300}
                  h={80}
                  color="var(--as-accent)"
                />
                <div
                  style={{
                    fontSize: 11.5,
                    color: "var(--as-text-secondary)",
                    marginTop: "var(--as-space-3)",
                    lineHeight: 1.55,
                  }}
                >
                  Dual-read window starts when backfill hits{" "}
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      color: "var(--as-text-primary)",
                    }}
                  >
                    100%
                  </span>
                  . We recommend at least{" "}
                  <span style={{ color: "var(--as-text-primary)" }}>7 days</span>{" "}
                  of dual-read to catch any divergence before dropping the source.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* History table */}
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">History · last 90 days</h3>
              <p className="as-card-subtitle">
                completed + aborted migrations
              </p>
            </div>
          </header>
          <DataTable<HistoryRow>
            cols={HISTORY_COLS}
            rows={HISTORY_MOCK}
            rowKey={(r) => r.column}
            caption="_system.embedding_migrations"
          />
        </section>
      </div>
    </ClusterShell>
  );
}
