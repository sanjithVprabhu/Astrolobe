# 17 · Metrics & dashboards

> Left rail of prebuilt dashboards (Query Perf, Buffer Pool, Compaction, WAL, Memtable, Storage, Connections, Embedding). 8-up KPI grid with sparklines per metric. Metric explorer field below with a 1080×72 sparkline.

| | |
|---|---|
| **Section** | Cluster — observability |
| **Component** | `Metrics` |
| **Source file** | [`stage4-all-cluster-obs.jsx`](../../stage4-all-cluster-obs.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Native dashboards for the common case. For serious operators, the page exports its panels as Grafana JSON — that's the right answer for them.

## Components & tokens used

`ClusterShell` · `KPI` · `Sparkline` · `as-chip` · `as-chip--accent`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Metrics() {
  const charts = [
    ["QPS",                   "84",     "/s",   "var(--as-accent)",          lineSeries(60)],
    ["p95 latency",           "84",     "ms",   "var(--as-modal-vector)",    lineSeries(60).map(v => v * 2.5)],
    ["Buffer pool hit",       "94",     "%",    "var(--as-success)",         lineSeries(60).map(v => 88 + (v % 8))],
    ["WAL fsync · p99",       "3.2",    "ms",   "var(--as-modal-text)",      lineSeries(60).map(v => 2 + (v % 4) / 2)],
    ["Compaction queue",      "2",      "files","var(--as-modal-graph)",     [3,4,4,3,2,2,2,3,4,4,3,2,2,2,2,2,2,3,3,2,2,2,2,2,2,2,2,2,3,2]],
    ["Memtable size",         "41",     "MB",   "var(--as-modal-relational)", lineSeries(60).map(v => 20 + v / 2)],
    ["Embedding queue",       "0",      "jobs", "var(--as-text-secondary)",  [12,8,4,2,1,0,0,2,4,6,8,4,0,0,0,0,0,0,0]],
    ["Files per tier · L0/L1/L2", "4/8/12", "", "var(--as-warn)",            [2,3,3,4,4,4,5,4,4,4,4,5,5,4,4]],
  ];

  return (
    <ClusterShell active="metrics" crumbs={["acme-prod", "Metrics", "Query performance"]}>
      <PageHeader
        eyebrow="Prometheus scrape · 5s · 412 series"
        title="Metrics"
        sub="Prebuilt dashboards rendered natively. Export to Grafana for serious operators — that's the right answer for them."
        right={<>
          <span className="as-chip">1h</span><span className="as-chip as-chip--accent">6h</span><span className="as-chip">24h</span><span className="as-chip">7d</span>
          <button className="as-btn as-btn--secondary as-btn--sm"><Ico n="download" sz={13} /> Grafana JSON</button>
        </>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "200px 1fr", minHeight: 0 }}>
        <aside style={{ borderRight: "1px solid var(--as-line)", padding: "14px 12px", overflow: "auto" }}>
          <div className="as-eyebrow" style={{ padding: "0 8px 8px" }}>Dashboards</div>
          {[
            ["Query performance", true],
            ["Buffer pool & cache", false],
            ["Compaction", false],
            ["WAL & durability", false],
            ["Memtable", false],
            ["Storage", false],
            ["Connections", false],
            ["Embedding pipeline", false],
          ].map(([n, a]) => (
            <div key={n} style={{ padding: "7px 10px", fontSize: 12.5, borderRadius: "var(--as-radius-sm)", background: a ? "var(--as-surface-2)" : "transparent", color: a ? "var(--as-text-primary)" : "var(--as-text-secondary)" }}>{n}</div>
          ))}
          <div className="as-eyebrow" style={{ padding: "16px 8px 6px" }}>Custom · v2</div>
          <div style={{ padding: "7px 10px", fontSize: 11, color: "var(--as-text-tertiary)" }}>Build dashboards →</div>
        </aside>

        <div style={{ overflow: "auto", padding: "16px 28px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
            {charts.map(([k, v, u, color, line]) => (
              <div key={k} style={{ padding: "12px 14px", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)" }}>
                <div className="as-eyebrow" style={{ marginBottom: 4 }}>{k}</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 8 }}>
                  <span style={{ fontFamily: "var(--as-font-display)", fontSize: 22, fontWeight: 500 }}>{v}</span>
                  <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 10.5, color: "var(--as-text-tertiary)" }}>{u}</span>
                </div>
                <Sparkline data={line} w={220} h={48} color={color} />
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16, padding: "14px 16px", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)" }}>
            <div className="as-eyebrow" style={{ marginBottom: 8 }}>Metric explorer</div>
            <div className="as-input" style={{ marginBottom: 8 }}>
              <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
              <input defaultValue="ll_buffer_pool_hit_ratio{tier=" />
              <span className="as-input-affix">type to filter · 412 metrics</span>
            </div>
            <Sparkline data={lineSeries(120).map(v => 88 + (v % 10))} w={1080} h={72} color="var(--as-accent)" />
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
