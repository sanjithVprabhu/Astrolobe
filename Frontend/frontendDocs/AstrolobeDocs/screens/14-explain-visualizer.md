# 14 · EXPLAIN visualizer ★

> The marquee screen. A plan tree rendered with modality-tinted nodes, the *hot* node glowing brass (the brand's signature card treatment). Right rail explains *why* this strategy was picked — alternatives considered, vector telemetry, file pruning, cost formula.

| | |
|---|---|
| **Section** | Cluster — daily surface |
| **Component** | `ExplainVisualizer` |
| **Source file** | [`stage4-all-cluster-obs.jsx`](../../stage4-all-cluster-obs.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Operators must trust the planner. This screen exposes the reasoning so they can.

## Components & tokens used

`ClusterShell` · `rgb(var(--as-modal-*-rgb))` · `as-shadow-glow` · `as-accent-soft` · `as-block-code`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function ExplainVisualizer() {
  // Plan tree node
  const Node = ({ op, modal, est, act, rows, cost, time, note, hot }) => (
    <div style={{
      padding: "10px 12px",
      border: `1px solid ${hot ? "var(--as-accent)" : `rgba(var(--as-modal-${modal}-rgb), 0.40)`}`,
      borderRadius: "var(--as-radius-sm)",
      background: hot ? "var(--as-accent-soft)" : `rgba(var(--as-modal-${modal}-rgb), 0.07)`,
      fontFamily: "var(--as-font-mono)", fontSize: 11.5,
      boxShadow: hot ? "var(--as-shadow-glow)" : "none",
      width: 360,
    }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span style={{ color: `rgb(var(--as-modal-${modal}-rgb))`, fontWeight: 500 }}>{op}</span>
        {hot && <span style={{ marginLeft: "auto", color: "var(--as-accent)", fontSize: 10 }}>HOT · divergent</span>}
      </div>
      {note && <div style={{ fontSize: 10.5, color: "var(--as-text-tertiary)", marginTop: 3, lineHeight: 1.4 }}>{note}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, marginTop: 6, fontSize: 10.5 }}>
        <span style={{ color: "var(--as-text-tertiary)" }}>est · {est}</span>
        <span style={{ color: hot ? "var(--as-warn)" : "var(--as-text-secondary)" }}>actual · {act}</span>
        <span style={{ color: "var(--as-text-tertiary)" }}>cost · {cost}</span>
        <span style={{ color: "var(--as-text-secondary)" }}>time · {time}</span>
      </div>
    </div>
  );

  const E = ({ children }) => <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>{children}</div>;
  const Edge = () => <div style={{ width: 1, height: 18, background: "var(--as-line-strong)" }} />;
  const Split = ({ children }) => (
    <div style={{ display: "flex", gap: 28 }}>
      {children}
    </div>
  );

  return (
    <ClusterShell active="explain" crumbs={["acme-prod", "EXPLAIN", "q_8a3f12 · ANALYZE"]}>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 340px", minHeight: 0 }}>
        {/* Main */}
        <div style={{ overflow: "auto", padding: "20px 28px" }}>
          {/* Plan header strip */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 18 }}>
            <div style={{ flex: 1 }}>
              <div className="as-eyebrow" style={{ marginBottom: 6 }}>Plan q_8a3f12 · ANALYZE · 42 ms · 10 rows</div>
              <h1 style={{ margin: 0, fontFamily: "var(--as-font-display)", fontSize: 22, fontWeight: 500, letterSpacing: "-0.012em" }}>
                Filtered ANN over Finance authors.&nbsp;
                <em style={{ fontFamily: "var(--as-font-editorial)", fontStyle: "italic", fontWeight: 400, color: "var(--as-text-secondary)" }}>
                  one structural plan — four modalities.
                </em>
              </h1>
            </div>
            <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="copy" sz={12} /> Plan JSON</button>
            <button className="as-btn as-btn--ghost as-btn--sm">Tree · DAG · text</button>
            <button className="as-btn as-btn--secondary as-btn--sm">Compare …</button>
          </div>

          {/* Strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, marginBottom: 22 }}>
            {[
              ["plan time",    "1.4 ms", "of 42"],
              ["exec time",    "40.6 ms", "98% of total"],
              ["peak mem",     "62 MB", "spill: 0"],
              ["est total cost", "8,412", "actual: 7,840"],
              ["recall@10",    "0.97", "from file footers"],
            ].map(([k, v, sub]) => (
              <div key={k} style={{ padding: "10px 14px", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-sm)", background: "var(--as-surface-1)" }}>
                <div className="as-eyebrow" style={{ marginBottom: 4 }}>{k}</div>
                <div style={{ fontFamily: "var(--as-font-display)", fontSize: 18, fontWeight: 500 }}>{v}</div>
                <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 10, color: "var(--as-text-tertiary)" }}>{sub}</div>
              </div>
            ))}
          </div>

          {/* Plan tree */}
          <div style={{ display: "flex", justifyContent: "center" }}>
            <E>
              <Node op="Limit (10)" modal="relational" est="10 rows" act="10 rows" cost="0.2" time="0.1 ms" />
              <Edge />
              <Node op="Sort by dist ASC" modal="relational" est="412 rows" act="412 rows" cost="22" time="0.4 ms" />
              <Edge />
              <Node op="HashJoin · author_node = users.id" modal="graph"
                    est="412 rows" act="412 rows" cost="184" time="3.2 ms"
                    note="reverse CSR · author edge · 1.4M edges · 18 files touched, 12 pruned via bloom" />
              <Edge />
              <Split>
                <E>
                  <Node op="IntegratedFilteredHNSWSearch" modal="vector"
                        hot
                        est="412 rows · selectivity 3.4%" act="488 rows · sel 4.0%"
                        cost="4,210" time="22.4 ms"
                        note="selected over post-filter HNSW: file-footer centroid dist suggested 3.4% match. layers: 4 · upper distance 1.8k · L0 distance 12.4k" />
                  <Edge />
                  <Node op="MorselScan · documents (filtered)" modal="vector"
                        est="files: 7/12 touched" act="files: 7 touched · 5 pruned (zone-map: created_at)"
                        cost="1,820" time="6.1 ms"
                        note="48 column chunks · int8 quantization · buffer pool hits 92%" />
                </E>
                <E>
                  <Node op="TextPostingMerge · MATCH 'exposure netting'" modal="text"
                        est="2,400 postings" act="2,612 postings"
                        cost="412" time="3.8 ms"
                        note="FST + PFOR-Delta · top-K aux list HIT · positions decoded for snippet" />
                  <Edge />
                  <Node op="BTreeRangeScan · users.team = 'Finance'" modal="relational"
                        est="184 rows" act="184 rows"
                        cost="48" time="0.9 ms"
                        note="B-tree on users(team) · 1 file · cardinality histogram fresh 2h" />
                </E>
              </Split>
            </E>
          </div>
        </div>

        {/* Right rail · selected operator */}
        <aside style={{ borderLeft: "1px solid var(--as-line)", padding: "20px 22px", overflow: "auto", background: "var(--as-bg)" }}>
          <div className="as-eyebrow" style={{ marginBottom: 6, color: "var(--as-accent)" }}>Selected · hot operator</div>
          <h3 style={{ margin: 0, fontFamily: "var(--as-font-display)", fontSize: 16, fontWeight: 500 }}>IntegratedFilteredHNSWSearch</h3>
          <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 10.5, color: "var(--as-text-tertiary)", marginTop: 4, letterSpacing: 0 }}>
            documents.embedding · cosine · m=32 · ef_construction=200
          </div>

          <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <div className="as-eyebrow" style={{ marginBottom: 6 }}>Why this strategy</div>
              <p style={{ margin: 0, fontSize: 12, color: "var(--as-text-secondary)", lineHeight: 1.55 }}>
                Estimated selectivity 3.4% (from file-footer centroid distance distribution) was above the integrated-search threshold of 1%. Alternatives considered: <span style={{ fontFamily: "var(--as-font-mono)" }}>post-filter HNSW</span> (cost 6,820 — rejected), <span style={{ fontFamily: "var(--as-font-mono)" }}>pre-filter scan + sort</span> (cost 12,310 — rejected).
              </p>
            </div>

            <div>
              <div className="as-eyebrow" style={{ marginBottom: 6 }}>Vector telemetry</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {[
                  ["layers traversed", "4 of 4"],
                  ["upper-layer dist comp", "1,842"],
                  ["L0 dist comp", "12,488"],
                  ["candidates returned", "488"],
                  ["recall@10 (footer est)", "0.97"],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--as-line-faint)", fontSize: 12 }}>
                    <span style={{ color: "var(--as-text-tertiary)" }}>{k}</span>
                    <span style={{ fontFamily: "var(--as-font-mono)" }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="as-eyebrow" style={{ marginBottom: 6 }}>Files</div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)" }}>
                <span style={{ color: "var(--as-text-primary)" }}>7 touched</span> / 12 total — 5 pruned via zone-map on <span style={{ fontFamily: "var(--as-font-mono)" }}>created_at</span>. Buffer pool hit rate <span style={{ fontFamily: "var(--as-font-mono)" }}>92%</span>.
              </div>
            </div>

            <div>
              <div className="as-eyebrow" style={{ marginBottom: 6 }}>Cost formula</div>
              <div className="as-block-code" style={{ padding: "10px 12px", fontSize: 10.5, lineHeight: 1.6 }}>
{`cost = C_upper·N_layers
     + C_L0·sqrt(N) / sel
     + C_io·files_touched
     = 1.8k + 1.6k·(488/3.4%)
       + 88·7
     ≈ 4,210`}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
