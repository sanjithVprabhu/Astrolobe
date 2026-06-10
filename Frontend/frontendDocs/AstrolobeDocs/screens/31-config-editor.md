# 31 · Configuration editor

> Filter rail with 6 category chips + a `1 restart-required pending` warn chip on the right. Settings table: name, effective value, *provenance* (runtime SET / per-user override / ll.conf / env var / compiled default), default, restart?, status.

| | |
|---|---|
| **Section** | Cluster — operations |
| **Component** | `ConfigEditor` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Edit settings with full provenance so operators always know *why* a value is what it is. Most settings apply without restart.

## Components & tokens used

`ClusterShell` · `DataTable` · `as-chip--accent` · `as-chip--warn` · `as-input--sm`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function ConfigEditor() {
  const rows = [
    ["storage.compaction.tier_ratio",     "4",        "default · 4",         "4",       "no",  "—"],
    ["query.work_mem",                    "256 MB",   "set by ravi · 6h",     "128 MB",  "no",  "session"],
    ["query.max_parallel_workers",        "8",        "default · 8",         "8",       "no",  "—"],
    ["embedding.default_concurrency",     "32",       "ll.conf · 32",        "16",      "no",  "—"],
    ["embedding.cache_size",              "2048 MB",  "ll.conf · 2048MB",    "1024 MB", "no",  "—"],
    ["wire.max_connections",              "1500",     "set by ravi · 12m",   "1000",    "yes", "restart-required · queued"],
    ["security.tls.min_version",          "1.3",      "ll.conf · 1.3",        "1.2",     "no",  "—"],
    ["security.api_key.bits",             "256",      "default · 256",        "256",     "no",  "—"],
    ["observability.slow_query_threshold","1000 ms",  "default · 1000 ms",    "1000 ms", "no",  "—"],
    ["observability.trace_sample_rate",   "0.01",     "ll.conf · 0.01",       "0.005",   "no",  "—"],
  ];
  return (
    <ClusterShell active="config" crumbs={["acme-prod", "Configuration"]}>
      <PageHeader
        eyebrow="ll.conf · validated · provenance tracked"
        title="Configuration"
        sub="Edit settings with full provenance — runtime SET, per-user override, ll.conf, env var, compiled default. Most settings apply without restart."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="download" sz={13} /> Export ll.conf</button>
          <button className="as-btn as-btn--secondary as-btn--sm">Validate</button>
          <button className="as-btn as-btn--primary as-btn--sm">Apply changes</button>
        </>}
      />

      <div style={{ display: "flex", gap: 8, padding: "10px 28px", borderBottom: "1px solid var(--as-line-faint)", alignItems: "center" }}>
        <div className="as-input as-input--sm" style={{ width: 260 }}>
          <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
          <input placeholder="filter settings…" />
        </div>
        <span className="as-chip as-chip--accent">all · 142</span>
        <span className="as-chip">storage</span>
        <span className="as-chip">query</span>
        <span className="as-chip">embedding</span>
        <span className="as-chip">security</span>
        <span className="as-chip">observability</span>
        <span className="as-chip">wire</span>
        <span style={{ flex: 1 }} />
        <span className="as-chip as-chip--warn">1 restart-required pending</span>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "0 28px" }}>
        <DataTable
          dense={false}
          cols={["Setting", "Effective", "Provenance", "Default", "Restart?", "Status"]}
          rows={rows.map(([k, v, prov, def, restart, status]) => [
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12 }}>{k}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-primary)" }}>{v}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{prov}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{def}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: restart === "yes" ? "var(--as-warn)" : "var(--as-text-tertiary)" }}>{restart}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: status.includes("queued") ? "var(--as-warn)" : "var(--as-text-tertiary)" }}>{status}</span>,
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
