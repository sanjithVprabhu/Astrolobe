# 06 · Clusters list

> Filter rail with environment + cloud + region chips, then a dense data table — state, version, p95, QPS, storage, env tag, and a per-row $/mo column for spend awareness.

| | |
|---|---|
| **Section** | Organization scope |
| **Component** | `ClustersList` |
| **Source file** | [`stage4-all-org.jsx`](../../stage4-all-org.jsx) |
| **Shell** | OrgShell |
| **Artboard size** | 1280 × 800 |

## Purpose

The inventory page. Bulk-tag, pause, snapshot. Destructive actions are gated on the `prod` tag.

## Components & tokens used

`OrgShell` · `PageHeader` · `DataTable` · `as-chip` · `as-chip--accent` · `as-input--sm`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function ClustersList() {
  const rows = [
    ["acme-prod",     "AWS us-west-2",  "Prod-M", "running",   "v1.0.0",  "32 ms", "84/s",  "218 MB", "prod",    "$1,340"],
    ["acme-staging",  "AWS us-west-2",  "Prod-S", "running",   "v1.0.0",  "41 ms", "12/s",  "62 MB",  "staging", "$680"],
    ["acme-eu-prod",  "AWS eu-west-1",  "Prod-M", "upgrading", "v0.9.4→0","—",     "—",     "180 MB", "prod",    "$1,340"],
    ["acme-dev",      "AWS us-east-1",  "Dev-S",  "paused",    "v1.0.0",  "—",     "—",     "14 MB",  "dev",     "$92"],
    ["embeddings-lab","GCP us-central1","Custom", "running",   "v1.0.0",  "58 ms", "3/s",   "42 MB",  "lab",     "$420"],
    ["acme-sandbox",  "AWS us-west-2",  "Dev-XS", "running",   "v1.0.0",  "62 ms", "1/s",   "8 MB",   "dev",     "$28"],
  ];

  return (
    <OrgShell active="clusters" crumbs={["acme", "Clusters"]}>
      <PageHeader
        eyebrow="6 clusters · 3 regions · 2 clouds"
        title="Clusters"
        sub="Filterable inventory. Bulk-tag, pause, or snapshot — destructive actions are gated on the prod tag."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="download" sz={13} /> Export</button>
          <button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> Create cluster</button>
        </>}
      />

      {/* Filter rail */}
      <div style={{ display: "flex", gap: 8, padding: "12px 28px", borderBottom: "1px solid var(--as-line-faint)", flexWrap: "wrap", alignItems: "center" }}>
        <div className="as-input as-input--sm" style={{ width: 240 }}>
          <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
          <input placeholder="Search by name, tag, ID…" />
        </div>
        <span className="as-chip as-chip--accent">all · 6</span>
        <span className="as-chip">prod · 3</span>
        <span className="as-chip">staging · 1</span>
        <span className="as-chip">dev · 2</span>
        <span style={{ width: 1, height: 18, background: "var(--as-line)", margin: "0 4px" }} />
        <span className="as-chip">AWS</span>
        <span className="as-chip">GCP</span>
        <span className="as-chip">us-west-2</span>
        <span style={{ flex: 1 }} />
        <span className="as-eyebrow" style={{ color: "var(--as-text-tertiary)" }}>0 selected</span>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "0 28px" }}>
        <DataTable
          dense={false}
          cols={["", "Cluster", "Region", "Shape", "State", "Version", "p95", "QPS", "Storage", "Env", "$/mo", ""]}
          rows={rows.map(([n, r, sh, s, v, lat, qps, st, env, cost]) => [
            <span style={{ width: 14, height: 14, border: "1px solid var(--as-line-strong)", borderRadius: 3, display: "inline-block" }} />,
            <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-primary)" }}>{n}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{r}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{sh}</span>,
            <span className={`as-chip ${s === "running" ? "as-chip--success" : s === "upgrading" ? "as-chip--warn" : ""}`}>
              <span className="as-chip-dot" /> {s}
            </span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{v}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{lat}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{qps}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{st}</span>,
            <span className="as-chip" style={{ fontSize: 10 }}>{env}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-primary)" }}>{cost}</span>,
            <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="more" sz={14} /></button>,
          ])}
        />
      </div>
    </OrgShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
