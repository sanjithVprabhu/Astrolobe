/**
 * W6.3 · EXPLAIN Visualizer
 *
 * The marquee screen — a plan tree rendered with modality-tinted
 * operator cards. The *hot* node (the one the cost model chose) glows
 * brass (the brand's signature treatment). The right rail explains
 * *why* this strategy was picked, the vector telemetry, file pruning,
 * and the cost formula.
 *
 * Server Component — no client state, no fetch. Mock data per W6.3.
 *
 * Plan node styling uses the existing `.as-explain-node` class from
 * `components.css` §7.2 for the inner label row, and inline styles
 * (via `var(--as-*)` tokens) for the modality-tinted card wrapper.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";

/* ---------------------------------------------------------------------
   Modality union — drives the border + background tint of every card
   ------------------------------------------------------------------- */

type Modality = "relational" | "vector" | "text" | "graph";

type PlanNode = {
  op: string;
  modal: Modality;
  est: string;
  act: string;
  cost: string;
  time: string;
  note?: string;
  hot?: boolean;
};

/* ---------------------------------------------------------------------
   Mock plan — the canonical "filtered ANN over Finance authors" plan
   ------------------------------------------------------------------- */

const leafLeft: ReadonlyArray<PlanNode> = [
  {
    op: "IntegratedFilteredHNSWSearch",
    modal: "vector",
    hot: true,
    est: "412 rows · selectivity 3.4%",
    act: "488 rows · sel 4.0%",
    cost: "4,210",
    time: "22.4 ms",
    note: "selected over post-filter HNSW: file-footer centroid dist suggested 3.4% match. layers: 4 · upper distance 1.8k · L0 distance 12.4k",
  },
  {
    op: "MorselScan · documents (filtered)",
    modal: "vector",
    est: "files: 7/12 touched",
    act: "files: 7 touched · 5 pruned",
    cost: "1,820",
    time: "6.1 ms",
    note: "48 column chunks · int8 quantization · buffer pool hits 92%",
  },
];

const leafRight: ReadonlyArray<PlanNode> = [
  {
    op: "TextPostingMerge · MATCH 'exposure netting'",
    modal: "text",
    est: "2,400 postings",
    act: "2,612 postings",
    cost: "412",
    time: "3.8 ms",
    note: "FST + PFOR-Delta · top-K aux list HIT · positions decoded for snippet",
  },
  {
    op: "BTreeRangeScan · users.team = 'Finance'",
    modal: "relational",
    est: "184 rows",
    act: "184 rows",
    cost: "48",
    time: "0.9 ms",
    note: "B-tree on users(team) · 1 file · cardinality histogram fresh 2h",
  },
];

const topNodes: ReadonlyArray<PlanNode> = [
  {
    op: "Limit (10)",
    modal: "relational",
    est: "10 rows",
    act: "10 rows",
    cost: "0.2",
    time: "0.1 ms",
  },
  {
    op: "Sort by dist ASC",
    modal: "relational",
    est: "412 rows",
    act: "412 rows",
    cost: "22",
    time: "0.4 ms",
  },
  {
    op: "HashJoin · author_node = users.id",
    modal: "graph",
    est: "412 rows",
    act: "412 rows",
    cost: "184",
    time: "3.2 ms",
    note: "reverse CSR · author edge · 1.4M edges · 18 files touched, 12 pruned via bloom",
  },
];

const summaryStats: ReadonlyArray<readonly [string, string, string]> = [
  ["plan time", "1.4 ms", "of 42"],
  ["exec time", "40.6 ms", "98% of total"],
  ["peak mem", "62 MB", "spill: 0"],
  ["est total cost", "8,412", "actual: 7,840"],
  ["recall@10", "0.97", "from file footers"],
];

const vectorTelemetry: ReadonlyArray<readonly [string, string]> = [
  ["layers traversed", "4 of 4"],
  ["upper-layer dist comp", "1,842"],
  ["L0 dist comp", "12,488"],
  ["candidates returned", "488"],
  ["recall@10 (footer est)", "0.97"],
];

/* ---------------------------------------------------------------------
   Page
   ------------------------------------------------------------------- */

export default async function ExplainPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const clusterLabel = id || "acme-prod";

  return (
    <ClusterShell
      active="explain"
      crumbs={[clusterLabel, "EXPLAIN", "q_8a3f12 · ANALYZE"]}
      snapshot="0x7F4B91"
      live
    >
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "1fr 340px",
          minHeight: 0,
        }}
      >
        {/* ---------- Main: header + stat strip + plan tree ---------- */}
        <div
          style={{
            overflow: "auto",
            padding: "var(--as-space-7) var(--as-space-8)",
            minHeight: 0,
          }}
        >
          {/* Plan header strip */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "var(--as-space-6)",
              marginBottom: "var(--as-space-7)",
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                className="as-eyebrow"
                style={{ marginBottom: "var(--as-space-3)" }}
              >
                Plan q_8a3f12 · ANALYZE · 42 ms · 10 rows
              </div>
              <h1
                style={{
                  margin: 0,
                  fontFamily: "var(--as-font-display)",
                  fontSize: "var(--as-text-22)",
                  fontWeight: "var(--as-weight-medium)",
                  letterSpacing: "var(--as-tracking-snug)",
                  lineHeight: "var(--as-leading-snug)",
                  color: "var(--as-text-primary)",
                }}
              >
                Filtered ANN over Finance authors.&nbsp;
                <em
                  style={{
                    fontFamily: "var(--as-font-editorial)",
                    fontStyle: "italic",
                    fontWeight: "var(--as-weight-regular)",
                    color: "var(--as-text-secondary)",
                  }}
                >
                  one structural plan — four modalities.
                </em>
              </h1>
            </div>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <CopyIcon /> Plan JSON
            </button>
            <button className="as-btn as-btn--ghost as-btn--sm">
              Tree · DAG · text
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              Compare …
            </button>
          </div>

          {/* 5-up summary stat strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: "var(--as-space-4)",
              marginBottom: "var(--as-space-8)",
            }}
          >
            {summaryStats.map(([k, v, sub]) => (
              <div
                key={k}
                style={{
                  padding: "var(--as-space-5) var(--as-space-6)",
                  border: "1px solid var(--as-line)",
                  borderRadius: "var(--as-radius-sm)",
                  background: "var(--as-surface-1)",
                  minWidth: 0,
                }}
              >
                <div
                  className="as-eyebrow"
                  style={{ marginBottom: "var(--as-space-2)" }}
                >
                  {k}
                </div>
                <div
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: "var(--as-text-18)",
                    fontWeight: "var(--as-weight-medium)",
                    color: "var(--as-text-primary)",
                  }}
                >
                  {v}
                </div>
                <div
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: "var(--as-text-10)",
                    color: "var(--as-text-tertiary)",
                    marginTop: 2,
                  }}
                >
                  {sub}
                </div>
              </div>
            ))}
          </div>

          {/* Plan tree — stacked: top → mid → split(left, right) */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
            }}
          >
            <Column>
              {topNodes.map((n, i) => (
                <Column key={n.op}>
                  <Node node={n} />
                  {i < topNodes.length - 1 && <Edge />}
                </Column>
              ))}
              <Edge />
              <Split>
                <Column>
                  {leafLeft.map((n, i) => (
                    <Column key={n.op}>
                      <Node node={n} />
                      {i < leafLeft.length - 1 && <Edge />}
                    </Column>
                  ))}
                </Column>
                <Column>
                  {leafRight.map((n, i) => (
                    <Column key={n.op}>
                      <Node node={n} />
                      {i < leafRight.length - 1 && <Edge />}
                    </Column>
                  ))}
                </Column>
              </Split>
            </Column>
          </div>
        </div>

        {/* ---------- Right rail: selected operator deep-dive ---------- */}
        <aside
          style={{
            borderLeft: "1px solid var(--as-line)",
            padding: "var(--as-space-7) var(--as-space-8)",
            overflow: "auto",
            background: "var(--as-bg)",
            minHeight: 0,
          }}
        >
          <div
            className="as-eyebrow"
            style={{
              marginBottom: "var(--as-space-3)",
              color: "var(--as-accent)",
            }}
          >
            Selected · hot operator
          </div>
          <h3
            style={{
              margin: 0,
              fontFamily: "var(--as-font-display)",
              fontSize: "var(--as-text-16)",
              fontWeight: "var(--as-weight-medium)",
              color: "var(--as-text-primary)",
            }}
          >
            IntegratedFilteredHNSWSearch
          </h3>
          <div
            style={{
              fontFamily: "var(--as-font-mono)",
              fontSize: "var(--as-text-10)",
              color: "var(--as-text-tertiary)",
              marginTop: "var(--as-space-2)",
              letterSpacing: 0,
            }}
          >
            documents.embedding · cosine · m=32 · ef_construction=200
          </div>

          <div
            style={{
              marginTop: "var(--as-space-7)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--as-space-7)",
            }}
          >
            <Section title="Why this strategy">
              <p
                style={{
                  margin: 0,
                  fontSize: "var(--as-text-12)",
                  color: "var(--as-text-secondary)",
                  lineHeight: "var(--as-leading-body)",
                }}
              >
                Estimated selectivity 3.4% (from file-footer centroid
                distance distribution) was above the integrated-search
                threshold of 1%. Alternatives considered:{" "}
                <span
                  style={{ fontFamily: "var(--as-font-mono)" }}
                >
                  post-filter HNSW
                </span>{" "}
                (cost 6,820 — rejected),{" "}
                <span style={{ fontFamily: "var(--as-font-mono)" }}>
                  pre-filter scan + sort
                </span>{" "}
                (cost 12,310 — rejected).
              </p>
            </Section>

            <Section title="Vector telemetry">
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--as-space-2)",
                }}
              >
                {vectorTelemetry.map(([k, v]) => (
                  <div
                    key={k}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "var(--as-space-2) 0",
                      borderBottom: "1px solid var(--as-line-faint)",
                      fontSize: "var(--as-text-12)",
                    }}
                  >
                    <span style={{ color: "var(--as-text-tertiary)" }}>
                      {k}
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Files">
              <p
                style={{
                  margin: 0,
                  fontSize: "var(--as-text-12)",
                  color: "var(--as-text-secondary)",
                  lineHeight: "var(--as-leading-body)",
                }}
              >
                <span style={{ color: "var(--as-text-primary)" }}>
                  7 touched
                </span>{" "}
                / 12 total — 5 pruned via zone-map on{" "}
                <span style={{ fontFamily: "var(--as-font-mono)" }}>
                  created_at
                </span>
                . Buffer pool hit rate{" "}
                <span style={{ fontFamily: "var(--as-font-mono)" }}>
                  92%
                </span>
                .
              </p>
            </Section>

            <Section title="Cost formula">
              <div
                className="as-block-code"
                style={{
                  padding: "var(--as-space-4) var(--as-space-5)",
                  fontSize: "var(--as-text-10)",
                  lineHeight: "var(--as-leading-mono)",
                }}
              >
                <pre style={{ margin: 0, whiteSpace: "pre" }}>
{`cost = C_upper·N_layers
     + C_L0·sqrt(N) / sel
     + C_io·files_touched
     = 1.8k + 1.6k·(488/3.4%)
       + 88·7
     ≈ 4,210`}
                </pre>
              </div>
            </Section>
          </div>
        </aside>
      </div>
    </ClusterShell>
  );
}

/* ---------------------------------------------------------------------
   Plan-tree primitives
   ------------------------------------------------------------------- */

function Node({ node }: { node: PlanNode }): React.ReactElement {
  const { op, modal, est, act, cost, time, note, hot } = node;
  const borderColor = hot
    ? "var(--as-accent)"
    : `rgba(var(--as-modal-${modal}-rgb), 0.40)`;
  const background = hot
    ? "var(--as-accent-soft)"
    : `rgba(var(--as-modal-${modal}-rgb), 0.07)`;
  const labelColor = `var(--as-modal-${modal})`;
  const boxShadow = hot ? "var(--as-shadow-glow)" : "none";

  return (
    <div
      style={{
        width: 360,
        padding: "var(--as-space-4) var(--as-space-5)",
        border: `1px solid ${borderColor}`,
        borderRadius: "var(--as-radius-sm)",
        background,
        fontFamily: "var(--as-font-mono)",
        fontSize: "var(--as-text-11)",
        color: "var(--as-text-primary)",
        boxShadow,
      }}
    >
      {/* Top row: operator name (+ HOT tag) */}
      <div
        className="as-explain-node"
        style={{ padding: 0 }}
      >
        <span
          className="as-explain-node-label"
          style={{
            color: labelColor,
            fontWeight: "var(--as-weight-medium)",
          }}
        >
          {op}
        </span>
        {hot && (
          <span
            style={{
              marginLeft: "auto",
              color: "var(--as-accent)",
              fontSize: "var(--as-text-10)",
              letterSpacing: "var(--as-tracking-eyebrow)",
              textTransform: "uppercase",
            }}
          >
            HOT · divergent
          </span>
        )}
      </div>
      {note && (
        <div
          style={{
            fontSize: "var(--as-text-10)",
            color: "var(--as-text-tertiary)",
            marginTop: "var(--as-space-2)",
            lineHeight: "var(--as-leading-mono)",
          }}
        >
          {note}
        </div>
      )}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "var(--as-space-2)",
          marginTop: "var(--as-space-3)",
          fontSize: "var(--as-text-10)",
        }}
      >
        <span style={{ color: "var(--as-text-tertiary)" }}>est · {est}</span>
        <span
          style={{
            color: hot ? "var(--as-warn)" : "var(--as-text-secondary)",
          }}
        >
          actual · {act}
        </span>
        <span style={{ color: "var(--as-text-tertiary)" }}>
          cost · {cost}
        </span>
        <span style={{ color: "var(--as-text-secondary)" }}>
          time · {time}
        </span>
      </div>
    </div>
  );
}

function Column({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "var(--as-space-3)",
        minWidth: 0,
      }}
    >
      {children}
    </div>
  );
}

function Edge(): React.ReactElement {
  return (
    <div
      aria-hidden="true"
      style={{
        width: 1,
        height: 18,
        background: "var(--as-line-strong)",
      }}
    />
  );
}

function Split({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      style={{
        display: "flex",
        gap: "var(--as-space-10)",
        alignItems: "flex-start",
        justifyContent: "center",
      }}
    >
      {children}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div>
      <div
        className="as-eyebrow"
        style={{ marginBottom: "var(--as-space-3)" }}
      >
        {title}
      </div>
      {children}
    </div>
  );
}

function CopyIcon(): React.ReactElement {
  return (
    <svg
      className="as-ico"
      width={12}
      height={12}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      style={{ marginRight: "var(--as-space-2)", verticalAlign: "-2px" }}
    >
      <rect x="8" y="8" width="12" height="12" rx="1.5" />
      <path d="M16 8 V5 a1.5 1.5 0 0 0 -1.5 -1.5 H5.5 A1.5 1.5 0 0 0 4 5 v9 a1.5 1.5 0 0 0 1.5 1.5 H8" />
    </svg>
  );
}
