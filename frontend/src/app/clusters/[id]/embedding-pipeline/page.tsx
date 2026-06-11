/**
 * W7.6 · Embedding pipeline — three model cards across the top
 * (queue depth, drain ETA, throughput, latency, error rate,
 * cache hit). Job queue table on the left, error breakdown +
 * throughput sparkline on the right.
 *
 * Active sidebar id: "embedding-pipeline".
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { DataTable, type DataTableColumn } from "@/components/atoms/DataTable";
import { Sparkline } from "@/components/atoms";
import { Ico } from "@/components/atoms/Ico";
import {
  EMBEDDING_MOCK,
  type EmbeddingModelCard,
  type EmbeddingJob,
  type EmbeddingErrorBucket,
} from "@/lib/mock/embedding";

function stateChipClass(state: EmbeddingModelCard["state"]): string {
  if (state === "migrating") return "as-chip as-chip--warn";
  return "as-chip as-chip--success";
}

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

function statusChipClass(status: EmbeddingJob["status"]): string {
  if (status === "completed") return "as-chip as-chip--success";
  if (status === "failed") return "as-chip as-chip--critical";
  if (status === "running") return "as-chip as-chip--accent";
  return "as-chip";
}

const JOB_COLS: ReadonlyArray<DataTableColumn<EmbeddingJob>> = [
  {
    key: "jobId",
    label: "Job",
    width: "110px",
    render: (r) => (
      <span style={{ ...mono, color: "var(--as-accent)" }}>{r.jobId}</span>
    ),
  },
  { key: "rowId", label: "Row", width: "100px", render: (r) => <span style={{ ...mono, color: "var(--as-text-secondary)" }}>{r.rowId}</span> },
  { key: "column", label: "Col", render: (r) => <span style={mono}>{r.column}</span> },
  { key: "model", label: "Model", width: "160px", render: (r) => <span style={{ ...mono, color: "var(--as-text-secondary)" }}>{r.model}</span> },
  {
    key: "status",
    label: "Status",
    width: "110px",
    render: (r) => <span className={statusChipClass(r.status)}>{r.status}</span>,
  },
  {
    key: "retryCount",
    label: "Retry",
    width: "64px",
    align: "right",
    render: (r) => (
      <span
        style={{
          ...mono,
          color: r.retryCount === 0 ? "var(--as-text-tertiary)" : "var(--as-warn)",
        }}
      >
        {r.retryCount}
      </span>
    ),
  },
  {
    key: "enqueued",
    label: "Enqueued",
    width: "100px",
    align: "right",
    render: (r) => <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>{r.enqueued}</span>,
  },
];

function errorToneColor(tone: EmbeddingErrorBucket["tone"]): string {
  if (tone === "warn") return "var(--as-warn)";
  if (tone === "critical") return "var(--as-critical)";
  return "var(--as-success)";
}

const monoLabel: React.CSSProperties = {
  ...mono,
  color: "var(--as-text-tertiary)",
  letterSpacing: 0,
};

function ModelCard({ m }: { m: EmbeddingModelCard }): React.ReactElement {
  return (
    <div
      style={{
        padding: "14px 16px",
        border: "1px solid var(--as-line)",
        borderRadius: "var(--as-radius-md)",
        background: "var(--as-surface-1)",
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--as-space-2)",
        }}
      >
        <span
          style={{
            fontFamily: "var(--as-font-mono)",
            fontSize: 12.5,
            color: "var(--as-text-primary)",
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {m.name}
        </span>
        <span style={{ flex: 1 }} />
        <span className={stateChipClass(m.state)}>
          <span className="as-chip-dot" />
          {m.state}
        </span>
      </div>
      <div
        style={{
          ...mono,
          color: "var(--as-text-tertiary)",
          marginTop: "var(--as-space-1)",
        }}
      >
        {m.spec}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "var(--as-space-3)",
          marginTop: "var(--as-space-4)",
        }}
      >
        {[
          ["queue depth", m.queueDepth],
          ["drain ETA", m.drainEta],
          ["throughput", m.throughput],
          ["latency", m.latency],
          ["error rate", m.errorRate],
          ["cache hit", m.cacheHit],
        ].map(([k, v]) => (
          <div key={k} style={{ fontSize: 11.5 }}>
            <div style={monoLabel}>{k}</div>
            <div
              style={{
                ...mono,
                fontSize: 12,
                color: "var(--as-text-primary)",
              }}
            >
              {v}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function EmbeddingPipelinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  return (
    <ClusterShell
      active="embedding-pipeline"
      crumbs={["acme-prod", "Embedding pipeline"]}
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
          <div className="as-eyebrow">3 active models · 142 columns · 0 failing</div>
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
            Embedding pipeline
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
            System-owned lifecycle. Queues, cache, retries, migrations — all here. Source text never persisted in the audit trail.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--as-space-3)", flex: "0 0 auto" }}>
          <button type="button" className="as-btn as-btn--ghost as-btn--sm">
            <Ico name="ext" size={13} />
            Failure webhook
          </button>
          <button type="button" className="as-btn as-btn--secondary as-btn--sm">
            Settings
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
        {/* Model strip */}
        <div>
          <div className="as-eyebrow" style={{ marginBottom: "var(--as-space-2)" }}>
            Models · queue · throughput · cache
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: "var(--as-space-4)",
            }}
          >
            {EMBEDDING_MOCK.models.map((m) => (
              <ModelCard key={m.name} m={m} />
            ))}
          </div>
        </div>

        {/* Jobs + errors/throughput */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.5fr 1fr",
            gap: "var(--as-space-5)",
            minHeight: 0,
          }}
        >
          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Job queue</h3>
                <p className="as-card-subtitle">
                  _system.embedding_jobs · 412 rows · status filter
                </p>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--as-space-2)",
                  flex: "0 0 auto",
                }}
              >
                <button type="button" className="as-btn as-btn--ghost as-btn--sm">
                  Re-enqueue failed
                </button>
                <button type="button" className="as-btn as-btn--ghost as-btn--sm">
                  Pause workers
                </button>
              </div>
            </header>
            <DataTable<EmbeddingJob>
              cols={JOB_COLS}
              rows={EMBEDDING_MOCK.jobs}
              rowKey={(r) => r.jobId}
              caption="_system.embedding_jobs"
            />
          </section>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--as-space-5)",
              minHeight: 0,
            }}
          >
            <section className="as-card">
              <header className="as-card-head">
                <div>
                  <h3 className="as-card-title">Error breakdown · 7d</h3>
                  <p className="as-card-subtitle">grouped by classifier</p>
                </div>
              </header>
              <div className="as-card-body">
                {EMBEDDING_MOCK.errors.map((eb, i) => (
                  <div
                    key={eb.label}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "var(--as-space-3)",
                      padding: "10px 0",
                      borderBottom:
                        i < EMBEDDING_MOCK.errors.length - 1
                          ? "1px solid var(--as-line-faint)"
                          : 0,
                    }}
                  >
                    <span
                      style={{
                        width: 28,
                        textAlign: "right",
                        fontFamily: "var(--as-font-display)",
                        fontSize: 18,
                        fontWeight: "var(--as-weight-medium)",
                        color: errorToneColor(eb.tone),
                        letterSpacing: "-0.012em",
                        fontVariantNumeric: "tabular-nums",
                        flex: "0 0 auto",
                      }}
                    >
                      {eb.count}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12.5 }}>{eb.label}</div>
                      <div
                        style={{
                          ...mono,
                          color: "var(--as-text-tertiary)",
                        }}
                      >
                        {eb.example}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="as-card">
              <header className="as-card-head">
                <div>
                  <h3 className="as-card-title">Throughput · 1h</h3>
                  <p className="as-card-subtitle">jobs/s over the last hour</p>
                </div>
              </header>
              <div className="as-card-body">
                <Sparkline
                  data={EMBEDDING_MOCK.throughputSeries}
                  w={400}
                  h={72}
                  color="var(--as-accent)"
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "var(--as-space-3)",
                    ...mono,
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  <span>1h ago</span>
                  <span style={{ color: "var(--as-text-primary)" }}>
                    588 jobs/s now
                  </span>
                  <span>now</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}
