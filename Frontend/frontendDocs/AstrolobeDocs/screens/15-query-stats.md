# 15 · Query statistics

> Dense `pg_stat_statements`-style table — hash, sample, count, total, mean, p95, p99, rows, errors. Time-window chips top-right.

| | |
|---|---|
| **Section** | Cluster — observability |
| **Component** | `QueryStats` |
| **Source file** | [`stage4-all-cluster-obs.jsx`](../../stage4-all-cluster-obs.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

LL's `pg_stat_statements`. Every column traces to `_system.query_stats`.

## Components & tokens used

`ClusterShell` · `PageHeader` · `DataTable` · `as-chip` · `as-chip--accent`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function QueryStats() {
  return (
    <ClusterShell active="query-stats" crumbs={["acme-prod", "Query stats"]}>
      <PageHeader
        eyebrow="_system.query_stats · last 24h · 4,212 unique hashes"
        title="Query statistics"
        sub="LL's pg_stat_statements. Sortable by total time, count, p99, errors — every cell traces to a system table."
        right={<>
          <span className="as-chip">24h</span><span className="as-chip">7d</span><span className="as-chip">30d</span>
          <button className="as-btn as-btn--secondary as-btn--sm"><Ico n="download" sz={13} /> Export</button>
        </>}
      />
      <div style={{ flex: 1, overflow: "auto" }}>
        <DataTable
          dense={false}
          cols={["Hash", "Sample (truncated)", "Count", "Total", "Mean", "p95", "p99", "Rows", "Errors", "Last seen"]}
          rows={[
            ["q_8a3f12", "WITH ranked AS (SELECT id, body <-> EMBED($1) AS dist, ts_rank(...)", "12,481", "642 s",  "51 ms",  "212 ms", "488 ms", "124k", "0",   "6m ago"],
            ["q_d1ee44", "SELECT u.id, COUNT(*) FROM users u JOIN PATH (u -[author]-> docu...", "8,210",   "402 s",  "49 ms",  "188 ms", "420 ms", "82k",  "2",   "18m ago"],
            ["q_2bc903", "SELECT * FROM documents WHERE title MATCH $1 ORDER BY ts_rank(...)", "6,820",   "194 s",  "28 ms",  "94 ms",  "212 ms", "68k",  "0",   "44m ago"],
            ["q_a1109b", "EXPLAIN ANALYZE SELECT id, body FROM documents WHERE team = $1...", "14",      "62 s",   "4.4 s",  "—",     "—",      "1",    "0",   "52m ago"],
            ["q_44b29e", "INSERT INTO documents (id, title, body, embedding) VALUES ($1, ...)", "32,400",  "186 s",  "5.7 ms", "12 ms",  "31 ms",  "32k",  "12",  "now"],
            ["q_7c0102", "SELECT id, title FROM documents WHERE created_at > $1 LIMIT 50",      "21,209",  "84 s",   "4.0 ms", "10 ms",  "22 ms",  "≥ 50", "0",   "1m ago"],
            ["q_55ee0f", "UPDATE documents SET title = $1 WHERE id = $2",                       "1,940",   "12 s",   "6.2 ms", "14 ms",  "28 ms",  "1",    "1",   "9m ago"],
            ["q_22fa11", "SELECT _system.compactions WHERE state = 'running'",                  "2,140",   "9 s",    "4.2 ms", "8 ms",   "16 ms",  "≤ 4",  "0",   "now"],
          ].map(([h, q, ct, tot, mean, p95, p99, rows, err, ls]) => [
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-accent)" }}>{h}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)", maxWidth: 380, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{q}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{ct}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-primary)" }}>{tot}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{mean}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: parseFloat(p95) > 200 ? "var(--as-warn)" : "var(--as-text-primary)" }}>{p95}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: parseFloat(p99) > 300 ? "var(--as-warn)" : "var(--as-text-primary)" }}>{p99}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{rows}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: err === "0" ? "var(--as-text-tertiary)" : "var(--as-critical)" }}>{err}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{ls}</span>,
          ])}
        />
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
