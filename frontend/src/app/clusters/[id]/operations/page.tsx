/**
 * W8.8 · Operations — compactions, vacuum, MVCC, GDPR
 *
 * Four KPIs on top (compactions queued, dead-tuple %, last
 * checkpoint, oldest MVCC snapshot). Below: a compactions table
 * on the left, quick actions + a warn-bordered Force-rewrite
 * (right-to-erasure) panel on the right.
 *
 * Active sidebar id: "operations" (sidebar uses "connectivity",
 * "compactions", "config", "maintenance", "integrations" — the
 * operations screen lives at "compactions" since that's the most
 * surface-level nav id).
 *
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, KPI, DataTable } from "@/components/atoms";

interface CompactionRow {
  readonly id: string;
  readonly table: string;
  readonly srcDst: string;
  readonly throughput: string;
  readonly progress: string;
  readonly started: string;
}

const COMPACTIONS: ReadonlyArray<CompactionRow> = [
  { id: "c_8214", table: "documents",     srcDst: "L1 → L2", throughput: "62 MB/s", progress: "82%",   started: "11 min ago" },
  { id: "c_8213", table: "audit_log",     srcDst: "L2 → L3", throughput: "—",       progress: "queued", started: "—" },
  { id: "c_8212", table: "embeddings_v2", srcDst: "L0 → L1", throughput: "—",       progress: "queued", started: "—" },
];

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

export default async function OperationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;

  return (
    <ClusterShell active="compactions" crumbs={["acme-prod", "Operations"]}>
      <PageHeader
        eyebrow="deep internals · compactions · vacuum · MVCC · GDPR"
        title="Operations"
        sub="The control surface for what's normally hidden. Trigger compactions. Run vacuum. Force-rewrite for right-to-erasure."
      />

      <div
        style={{
          flex: 1,
          padding: "16px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-4)",
        }}
      >
        {/* KPIs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "var(--as-space-3)",
          }}
        >
          <KPI
            label="Compactions · queued"
            value="2"
            unit="files"
            delta="L1 → L2 · 80%"
            tone="neutral"
          />
          <KPI
            label="Vacuum · dead-tuple"
            value="3.2"
            unit="%"
            delta="oldest active txn · 12 min"
            tone="neutral"
          />
          <KPI
            label="Checkpoints · last"
            value="4 min"
            delta="every 5 min or 1 GB WAL"
            tone="neutral"
          />
          <KPI
            label="MVCC · oldest snapshot"
            value="0x7F4A11"
            delta="held by analyst_ro · 12 min"
            tone="neutral"
          />
        </div>

        {/* Compactions + quick actions */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.5fr 1fr",
            gap: "var(--as-space-4)",
          }}
        >
          <section className="as-card" style={{ overflow: "hidden" }}>
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Compactions · live</h3>
                <div className="as-card-subtitle">
                  _system.compactions · tiered policy
                </div>
              </div>
            </header>
            <DataTable<CompactionRow>
              cols={[
                {
                  key: "id",
                  label: "id",
                  width: "90px",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-accent)" }}>
                      {r.id}
                    </span>
                  ),
                },
                {
                  key: "table",
                  label: "Table",
                  width: "minmax(120px, 1fr)",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.table}
                    </span>
                  ),
                },
                {
                  key: "srcDst",
                  label: "src → dst",
                  width: "100px",
                  render: (r) => <span style={mono}>{r.srcDst}</span>,
                },
                {
                  key: "throughput",
                  label: "Throughput",
                  width: "100px",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                      {r.throughput}
                    </span>
                  ),
                },
                {
                  key: "progress",
                  label: "Progress",
                  width: "90px",
                  render: (r) => (
                    <span
                      style={{
                        ...mono,
                        color:
                          r.progress === "queued"
                            ? "var(--as-text-tertiary)"
                            : r.progress.endsWith("%")
                              ? "var(--as-warn)"
                              : "var(--as-text-primary)",
                      }}
                    >
                      {r.progress}
                    </span>
                  ),
                },
                {
                  key: "started",
                  label: "Started",
                  width: "110px",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>
                      {r.started}
                    </span>
                  ),
                },
              ]}
              rows={COMPACTIONS}
              rowKey={(r) => r.id}
              dense
              caption="Compactions"
            />
            <div
              style={{
                padding: "12px 16px",
                borderTop: "1px solid var(--as-line-faint)",
                fontSize: 11.5,
                color: "var(--as-text-secondary)",
              }}
            >
              <span style={{ color: "var(--as-text-tertiary)" }}>policy:</span>{" "}
              tiered · 4× size ratio · max-overlapping 8 · write-amp ~ 5×
              (HNSW-tuned)
            </div>
          </section>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "var(--as-space-4)" }}
          >
            <section className="as-card">
              <header className="as-card-head">
                <div>
                  <h3 className="as-card-title">Quick actions</h3>
                  <div className="as-card-subtitle">deep-interval controls</div>
                </div>
              </header>
              <div
                className="as-card-body"
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  className="as-btn as-btn--secondary as-btn--sm"
                >
                  Force checkpoint
                </button>
                <button
                  type="button"
                  className="as-btn as-btn--secondary as-btn--sm"
                >
                  Vacuum all
                </button>
                <button
                  type="button"
                  className="as-btn as-btn--secondary as-btn--sm"
                >
                  Reindex (selected)
                </button>
                <button
                  type="button"
                  className="as-btn as-btn--secondary as-btn--sm"
                >
                  Stage file-format migrate
                </button>
              </div>
            </section>

            <section
              className="as-card"
              style={{ borderColor: "var(--as-warn)" }}
            >
              <header className="as-card-head">
                <div>
                  <h3 className="as-card-title">Force-rewrite · GDPR</h3>
                  <div className="as-card-subtitle">
                    urgent-deletion path · gated
                  </div>
                </div>
              </header>
              <div
                className="as-card-body"
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: "var(--as-text-secondary)",
                    lineHeight: 1.55,
                  }}
                >
                  <span style={{ color: "var(--as-text-primary)" }}>
                    FORCE REWRITE
                  </span>{" "}
                  rebuilds files to physically remove tombstoned rows
                  immediately, before next compaction. Used for
                  right-to-erasure requests with regulatory deadlines.
                </p>
                <div className="as-input as-input--sm">
                  <input placeholder="table · users WHERE id IN (...)" readOnly />
                </div>
                <button
                  type="button"
                  className="as-btn as-btn--destructive as-btn--sm"
                  style={{ alignSelf: "flex-start" }}
                >
                  Stage FORCE REWRITE …
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}
