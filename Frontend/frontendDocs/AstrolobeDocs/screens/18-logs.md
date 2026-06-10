# 18 · Logs viewer

> Stream switcher + level + component filter on the left. Tail stream on the right, rendered as monospace lines with timestamp · level · component · message coloring.

| | |
|---|---|
| **Section** | Cluster — observability |
| **Component** | `Logs` |
| **Source file** | [`stage4-all-cluster-obs.jsx`](../../stage4-all-cluster-obs.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Tail and search. Live by default. Long-term retention goes to Vector / Fluent Bit / Filebeat — log shipping is not LL's job.

## Components & tokens used

`ClusterShell` · `as-input--sm` · `as-block-code` · `as-chip--accent`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Logs() {
  return (
    <ClusterShell active="logs" crumbs={["acme-prod", "Logs", "server · live"]}>
      <PageHeader
        eyebrow="server · slow query · audit · 3 streams"
        title="Logs"
        sub="Tail and search. Live by default. For long-term retention, ship to Vector / Fluent Bit / Filebeat — log shipping is not LL's job."
        right={<>
          <span className="as-chip as-chip--accent"><span className="as-pulse" style={{ width: 6, height: 6 }} />live</span>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="pause" sz={13} /> Pause</button>
          <button className="as-btn as-btn--secondary as-btn--sm">Log shipping →</button>
        </>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "200px 1fr", minHeight: 0 }}>
        <aside style={{ borderRight: "1px solid var(--as-line)", padding: "14px 12px" }}>
          <div className="as-eyebrow" style={{ padding: "0 8px 8px" }}>Stream</div>
          {[["server", true], ["slow query", false], ["audit", false]].map(([n, a]) => (
            <div key={n} style={{ padding: "7px 10px", fontSize: 12.5, borderRadius: "var(--as-radius-sm)", background: a ? "var(--as-surface-2)" : "transparent", color: a ? "var(--as-text-primary)" : "var(--as-text-secondary)" }}>{n}</div>
          ))}

          <div className="as-eyebrow" style={{ padding: "16px 8px 6px" }}>Level</div>
          {["trace", "debug", "info", "warn", "error"].map((l, i) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", fontSize: 12 }}>
              <span style={{ width: 12, height: 12, border: "1.5px solid var(--as-line-strong)", borderRadius: 2, background: i > 1 ? "var(--as-accent)" : "transparent" }} />
              <span style={{ color: i > 1 ? "var(--as-text-primary)" : "var(--as-text-tertiary)" }}>{l}</span>
            </div>
          ))}

          <div className="as-eyebrow" style={{ padding: "16px 8px 6px" }}>Component</div>
          {["planner", "executor", "wal", "compactor", "embed-worker", "wire-grpc", "wire-pg"].map(c => (
            <div key={c} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", fontSize: 12, color: "var(--as-text-secondary)" }}>
              <span style={{ width: 12, height: 12, border: "1.5px solid var(--as-line-strong)", borderRadius: 2, background: "var(--as-accent)" }} />
              <span>{c}</span>
            </div>
          ))}
        </aside>

        <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ display: "flex", gap: 8, padding: "10px 28px", borderBottom: "1px solid var(--as-line-faint)" }}>
            <div className="as-input as-input--sm" style={{ flex: 1 }}>
              <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
              <input placeholder='free text · component:planner · level≥warn' />
            </div>
            <button className="as-btn as-btn--ghost as-btn--sm">JSON view</button>
          </div>
          <div className="as-block-code" style={{ flex: 1, borderRadius: 0, border: 0, padding: "10px 18px", fontSize: 11.5, lineHeight: 1.6, overflow: "auto" }}>
<pre style={{ margin: 0 }}>{[
  ["14:22:08.412", "info ", "executor",   "q_8a3f12 begin · txn=t_4a812 · snapshot=0x7F4B91"],
  ["14:22:08.418", "debug", "planner",    "selected IntegratedFilteredHNSWSearch · sel=0.034 alt=post-filter rejected"],
  ["14:22:08.422", "info ", "embed",      "EMBED('exposure netting','oai/text-3-large@v1') cache miss · dispatching"],
  ["14:22:10.262", "warn ", "embed",      "embedding API latency 1840 ms · model=text-3-large · provider=openai"],
  ["14:22:10.282", "info ", "executor",   "spill to disk · sort buffer=256MB needed=338MB · file=tmp_t4a812_01"],
  ["14:22:10.824", "info ", "executor",   "q_8a3f12 done · 10 rows · 2.41s · plan=q_8a3f12 cached"],
  ["14:22:11.001", "info ", "compactor",  "L1→L2 compaction begin · files=4 src_bytes=82MB"],
  ["14:22:11.418", "info ", "wal",        "group commit batch · 12 txns · fsync=2.8 ms"],
  ["14:22:11.488", "info ", "wire-grpc",  "new conn 10.2.4.18:54122 user=sasha tls=1.3"],
  ["14:22:12.002", "info ", "wire-pg",    "auth SCRAM-SHA-256 success user=analyst_ro"],
  ["14:22:12.412", "info ", "executor",   "q_2bc903 begin · txn=t_4a813"],
  ["14:22:12.448", "debug", "planner",    "BTreeRangeScan · users(team) · 1 file · sel=0.18"],
  ["14:22:12.488", "info ", "executor",   "q_2bc903 done · 50 rows · 76 ms"],
].map(([t, lv, c, m], i) => (
  <div key={i} style={{ whiteSpace: "pre" }}>
    <span style={{ color: "var(--as-text-tertiary)" }}>{t} </span>
    <span style={{ color: lv === "warn " ? "var(--as-warn)" : lv === "error" ? "var(--as-critical)" : "var(--as-modal-relational)" }}>{lv}</span>
    <span style={{ color: "var(--as-modal-graph)" }}>  {c.padEnd(10)}</span>
    <span> {m}</span>
  </div>
))}</pre>
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
