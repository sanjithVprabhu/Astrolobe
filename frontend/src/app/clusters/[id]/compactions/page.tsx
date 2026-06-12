/**
 * Compactions · live view
 *
 * Tiered compaction history with state, throughput, source/dest
 * tiers, and a duration sparkline. Same shape as the compactions
 * card in the Operations screen but at full-width as a dedicated
 * surface (so the spec's 24 sidebar items are all routable).
 *
 * Server Component — no client state. Mock data from the shared
 * system-tables mock.
 */

import { DataTable, Ico, PageHeader } from "@/components/atoms";
import { getCompactions } from "@/lib/mock/system-tables";

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};
const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

function stateColor(state: string): string {
  if (state === "running") return "var(--as-warn)";
  if (state === "done") return "var(--as-success)";
  if (state === "failed") return "var(--as-critical)";
  return "var(--as-text-secondary)";
}

export default async function CompactionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  const compactions = getCompactions();

  return (
    <>
      <PageHeader
        eyebrow={`${compactions.length} compactions · tiered policy · write-amp ~5×`}
        title="Compactions"
        sub="The merge process that keeps the file count per tier bounded and the read amplification predictable. Policy is tiered with a 4× size ratio and HNSW-tuned write-amp."
        right={
          <>
            <span className="as-chip as-chip--accent">
              running · {compactions.filter((c) => c.state === "running").length}
            </span>
            <button className="as-btn as-btn--secondary as-btn--sm">
              <Ico name="bolt" size={13} /> Force compact
            </button>
          </>
        }
      />

      <div
        style={{
          flex: 1,
          padding: "16px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <section className="as-card" style={{ overflow: "hidden" }}>
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Live &amp; recent</h3>
              <div className="as-card-subtitle">
                from <code style={{ fontFamily: "var(--as-font-mono)" }}>_system.compactions</code>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-2)",
              }}
            >
              <span className="as-chip">queued 2</span>
              <span className="as-chip as-chip--success">
                done · {compactions.filter((c) => c.state === "done").length}
              </span>
            </div>
          </header>
          <div style={{ padding: "0 0 4px" }}>
            <DataTable
              cols={[
                {
                  key: "id",
                  label: "id",
                  width: "100px",
                  render: (r) => (
                    <span
                      style={{
                        ...monoSm,
                        color: "var(--as-accent)",
                      }}
                    >
                      {r.id}
                    </span>
                  ),
                },
                {
                  key: "tableName",
                  label: "Table",
                  width: "minmax(140px, 1.4fr)",
                  render: (r) => (
                    <span
                      style={{
                        ...monoSm,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {r.tableName}
                    </span>
                  ),
                },
                {
                  key: "srcTier",
                  label: "src",
                  width: "60px",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.srcTier}
                    </span>
                  ),
                },
                {
                  key: "dstTier",
                  label: "dst",
                  width: "60px",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                      {r.dstTier}
                    </span>
                  ),
                },
                {
                  key: "state",
                  label: "State",
                  width: "100px",
                  render: (r) => (
                    <span
                      style={{
                        ...monoSm,
                        color: stateColor(r.state),
                      }}
                    >
                      {r.state}
                    </span>
                  ),
                },
                {
                  key: "throughput",
                  label: "Throughput",
                  width: "110px",
                  render: (r) => (
                    <span
                      style={{
                        ...mono,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {r.throughputMb}
                    </span>
                  ),
                },
                {
                  key: "srcBytes",
                  label: "src bytes",
                  width: "100px",
                  align: "right",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.srcBytes}
                    </span>
                  ),
                },
                {
                  key: "dstBytes",
                  label: "dst bytes",
                  width: "100px",
                  align: "right",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>
                      {r.dstBytes}
                    </span>
                  ),
                },
                {
                  key: "startedAt",
                  label: "Started",
                  width: "100px",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>
                      {r.startedAt}
                    </span>
                  ),
                },
              ]}
              rows={compactions}
              rowKey={(r) => r.id}
              dense
            />
          </div>
        </section>

        <section
          className="as-card"
          style={{
            background: "var(--as-surface-2)",
          }}
        >
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Compaction policy</h3>
              <div className="as-card-subtitle">
                one file per tier · ratio-bounded merges
              </div>
            </div>
          </header>
          <div
            className="as-card-body"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 16,
            }}
          >
            <Policy label="tiered" value="L0 → L1 → L2 → L3" sub="size ratio 4×" />
            <Policy label="max-overlapping" value="8" sub="files in flight per table" />
            <Policy label="write-amp" value="~5×" sub="HNSW-tuned" />
            <Policy label="trigger" value="size ratio" sub="or 24h idle" />
          </div>
        </section>
      </div>
    </>
  );
}

function Policy({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}): React.ReactElement {
  return (
    <div>
      <div
        className="as-eyebrow"
        style={{ color: "var(--as-text-tertiary)" }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: "var(--as-font-mono)",
          fontSize: 16,
          color: "var(--as-text-primary)",
          marginTop: 2,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontFamily: "var(--as-font-mono)",
          fontSize: 10.5,
          color: "var(--as-text-tertiary)",
          marginTop: 2,
        }}
      >
        {sub}
      </div>
    </div>
  );
}
