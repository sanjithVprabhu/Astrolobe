/**
 * W7.4-tracing · Distributed tracing v2 (preview)
 *
 * The tracing view ships in v2. For now: a fireline (timeline of
 * spans per query) for the most recent slow query, with a
 * per-service breakdown underneath. The view is mock-only in v1
 * — once `_system.spans` is queryable, this becomes a real
 * Span → Trace → Query navigation.
 *
 * Top: a "what v1 ships" status bar.
 * Middle: the trace flame-graph for q_8a3f12.
 * Bottom: the per-service table (component, p50, p99, count,
 * error rate).
 */

import { DataTable, Ico, PageHeader } from "@/components/atoms";

const SPANS: ReadonlyArray<{
  readonly name: string;
  readonly service: string;
  readonly startMs: number;
  readonly durationMs: number;
  readonly kind: "rel" | "vec" | "txt" | "gph";
}> = [
  { name: "query · q_8a3f12", service: "executor",  startMs: 0,    durationMs: 2410, kind: "rel" },
  { name: "IntegratedFilteredHNSWSearch", service: "executor", startMs: 4, durationMs: 22, kind: "vec" },
  { name: "MorselScan · documents", service: "executor", startMs: 14, durationMs: 6, kind: "vec" },
  { name: "TextPostingMerge · exposure netting", service: "executor", startMs: 18, durationMs: 4, kind: "txt" },
  { name: "BTreeRangeScan · users.team", service: "executor", startMs: 20, durationMs: 1, kind: "rel" },
  { name: "HashJoin · author_node", service: "executor", startMs: 22, durationMs: 3, kind: "gph" },
  { name: "EMBED('exposure netting', 'oai/text-3-large')", service: "embed-worker", startMs: 6, durationMs: 1840, kind: "vec" },
  { name: "openai · /v1/embeddings", service: "external", startMs: 14, durationMs: 1810, kind: "vec" },
  { name: "wire-grpc · conn 10.0.1.42", service: "wire", startMs: 0, durationMs: 2410, kind: "rel" },
];

const PER_SERVICE: ReadonlyArray<{
  readonly service: string;
  readonly p50: string;
  readonly p99: string;
  readonly count: string;
  readonly err: string;
}> = [
  { service: "executor",    p50: "12 ms",  p99: "84 ms",   count: "4,212 / 24h", err: "0.4%" },
  { service: "planner",     p50: "0.8 ms", p99: "4 ms",    count: "4,212 / 24h", err: "0.0%" },
  { service: "embed-worker", p50: "62 ms", p99: "1,820 ms", count: "412 / 24h", err: "0.7%" },
  { service: "compactor",   p50: "120 ms", p99: "640 ms",  count: "62 / 24h",  err: "0.0%" },
  { service: "wal",         p50: "2.8 ms", p99: "3.2 ms",  count: "84,212 / 24h", err: "0.0%" },
  { service: "wire-grpc",   p50: "0.4 ms", p99: "2 ms",    count: "12,418 / 24h", err: "0.0%" },
  { service: "wire-pg",     p50: "0.6 ms", p99: "3 ms",    count: "2,408 / 24h", err: "0.0%" },
];

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};
const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

const KIND_COLORS: Record<(typeof SPANS)[number]["kind"], string> = {
  rel: "var(--as-modal-relational)",
  vec: "var(--as-modal-vector)",
  txt: "var(--as-modal-text)",
  gph: "var(--as-modal-graph)",
};

export default async function TracingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  const { id } = await params;
  const clusterId = id || "acme-prod";
  const totalSpan = Math.max(...SPANS.map((s) => s.startMs + s.durationMs));
  const traceWidth = 800;

  return (
    <>
      <PageHeader
        eyebrow="v2 preview · live spans in v2"
        title="Distributed tracing"
        sub="Spans are emitted per executor and embed worker call. In v1 they're visible as a per-query flame; in v2 they'll flow to OTLP and back."
        right={
          <>
            <span className="as-chip" aria-label="v2 preview">
              v2
            </span>
            <button
              className="as-btn as-btn--ghost as-btn--sm"
              disabled
              style={{ opacity: 0.5 }}
              aria-disabled="true"
            >
              <Ico name="ext" size={13} /> OTLP endpoint
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              <Ico name="download" size={13} /> Export spans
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
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">
                Trace · q_8a3f12 ·{" "}
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 13,
                    color: "var(--as-text-secondary)",
                  }}
                >
                  2.41 s
                </span>
              </h3>
              <div className="as-card-subtitle">
                plan q_8a3f12 · 9 spans · 0 errors · {clusterId}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-2)",
                flex: "0 0 auto",
              }}
            >
              <span className="as-chip as-chip--accent">latest</span>
              <button className="as-btn as-btn--ghost as-btn--sm">
                <Ico name="history" size={13} /> Older traces
              </button>
            </div>
          </header>
          <div className="as-card-body">
            {/* Timeline ruler */}
            <div
              style={{
                position: "relative",
                height: 18,
                marginBottom: 6,
                fontFamily: "var(--as-font-mono)",
                fontSize: 9.5,
                color: "var(--as-text-tertiary)",
              }}
            >
              {Array.from({ length: 11 }, (_, i) => {
                const pct = (i * 10);
                const ms = (pct / 100) * totalSpan;
                return (
                  <span
                    key={i}
                    style={{
                      position: "absolute",
                      left: `${pct}%`,
                      transform: "translateX(-50%)",
                    }}
                  >
                    {ms < 1 ? `${(ms * 1000).toFixed(0)} µs` : `${ms.toFixed(0)} ms`}
                  </span>
                );
              })}
            </div>
            <div
              style={{
                position: "relative",
                height: SPANS.length * 28 + 8,
                background: "var(--as-bg)",
                border: "1px solid var(--as-line-faint)",
                borderRadius: "var(--as-radius-sm)",
                padding: "6px 0",
              }}
            >
              {SPANS.map((s, i) => {
                const left = (s.startMs / totalSpan) * traceWidth;
                const width = Math.max(
                  8,
                  (s.durationMs / totalSpan) * traceWidth,
                );
                return (
                  <div
                    key={s.name}
                    style={{
                      position: "absolute",
                      left: 12 + left,
                      top: 6 + i * 28,
                      width,
                      height: 22,
                      borderRadius: 3,
                      background: KIND_COLORS[s.kind],
                      opacity: 0.85,
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: 6,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                      fontSize: 10.5,
                      color: "var(--as-text-primary)",
                      fontFamily: "var(--as-font-mono)",
                    }}
                    title={`${s.name} · ${s.durationMs} ms`}
                  >
                    {s.name}
                  </div>
                );
              })}
            </div>
            <div
              style={{
                marginTop: 10,
                display: "flex",
                gap: 12,
                ...mono,
                color: "var(--as-text-tertiary)",
              }}
            >
              <Legend swatch="var(--as-modal-relational)" label="rel" />
              <Legend swatch="var(--as-modal-vector)" label="vec" />
              <Legend swatch="var(--as-modal-text)" label="txt" />
              <Legend swatch="var(--as-modal-graph)" label="gph" />
            </div>
          </div>
        </section>

        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Per-service · 24h</h3>
              <div className="as-card-subtitle">
                aggregated from the local span buffer · rolls to _system.spans in v2
              </div>
            </div>
          </header>
          <div style={{ padding: "0 0 4px" }}>
            <DataTable<(typeof PER_SERVICE)[number]>
              cols={[
                {
                  key: "service",
                  label: "Service",
                  width: "minmax(160px, 1.4fr)",
                  render: (r) => (
                    <span
                      style={{
                        ...monoSm,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {r.service}
                    </span>
                  ),
                },
                {
                  key: "p50",
                  label: "p50",
                  width: "100px",
                  align: "right",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.p50}
                    </span>
                  ),
                },
                {
                  key: "p99",
                  label: "p99",
                  width: "100px",
                  align: "right",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-modal-vector)" }}>
                      {r.p99}
                    </span>
                  ),
                },
                {
                  key: "count",
                  label: "Count",
                  width: "minmax(140px, 1fr)",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.count}
                    </span>
                  ),
                },
                {
                  key: "err",
                  label: "Error rate",
                  width: "120px",
                  align: "right",
                  render: (r) => {
                    const n = parseFloat(r.err);
                    const color =
                      n > 1
                        ? "var(--as-critical)"
                        : n > 0
                          ? "var(--as-warn)"
                          : "var(--as-success)";
                    return (
                      <span style={{ ...mono, color }}>{r.err}</span>
                    );
                  },
                },
              ]}
              rows={PER_SERVICE}
              rowKey={(r) => r.service}
            />
          </div>
        </section>
      </div>
    </>
  );
}

function Legend({
  swatch,
  label,
}: {
  swatch: string;
  label: string;
}): React.ReactElement {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontFamily: "var(--as-font-mono)",
        fontSize: 10.5,
        color: "var(--as-text-tertiary)",
      }}
    >
      <span
        aria-hidden
        style={{
          width: 10,
          height: 10,
          background: swatch,
          borderRadius: 2,
          opacity: 0.85,
        }}
      />
      {label}
    </span>
  );
}
