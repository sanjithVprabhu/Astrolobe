# 09 · Billing & usage

> Hero spend card with a sparkline on top. Per-cluster cost breakdown on the left, metered units (queries, vector dist comp, embedding API calls, WAL bytes, storage GB-hours, egress) on the right.

| | |
|---|---|
| **Section** | Organization scope |
| **Component** | `BillingUsage` |
| **Source file** | [`stage4-all-org.jsx`](../../stage4-all-org.jsx) |
| **Shell** | OrgShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Pre-bill counters from the metering subsystem. Every line traces to a system table — no estimates.

## Components & tokens used

`OrgShell` · `KPI` · `Sparkline` · `MiniBars` · `DataTable`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function BillingUsage() {
  const series = [22, 28, 26, 31, 34, 30, 35, 38, 36, 42, 44, 48, 46, 52, 56, 58, 62, 64, 68, 72, 70, 74, 78, 84, 86, 90, 88, 94, 96, 98];

  return (
    <OrgShell active="billing" crumbs={["acme", "Billing"]}>
      <PageHeader
        eyebrow="November 2026 · 9 days in"
        title="Billing & usage"
        sub="Pre-bill counters from the metering subsystem. Every line is traceable to a system table — no estimates."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="download" sz={13} /> Invoices</button>
          <button className="as-btn as-btn--secondary as-btn--sm">Set alert</button>
        </>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Big KPI row */}
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr", gap: 12 }}>
          <Card title="Spend · month-to-date" subtitle="forecast · contract · last month" right={<span className="as-chip">USD</span>}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
              <span style={{ fontFamily: "var(--as-font-display)", fontSize: 44, fontWeight: 500, letterSpacing: "-0.018em" }}>$2,840</span>
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-tertiary)" }}>· forecast $4,180 · contract $5,000</span>
            </div>
            <div style={{ marginTop: 8 }}>
              <Sparkline data={series} w={520} h={48} />
            </div>
          </Card>
          <KPI label="Queries · 30d" value="48.2" unit="M" delta="+ 6% vs prev 30d" tone="up" />
          <KPI label="Vector dist comp · 30d" value="312" unit="M" delta="+ 22%" tone="up" />
          <KPI label="Embedding API · 30d" value="86" unit="k calls" delta="— $42 pass-through" tone="neutral" />
        </div>

        {/* Per-cluster + Per-unit */}
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, flex: 1, minHeight: 0 }}>
          <Card title="Per-cluster breakdown" subtitle="USD · current period" pad={false}>
            <DataTable
              cols={["Cluster", "Compute", "Storage", "Egress", "Embed API", "Backup", "MTD"]}
              rows={[
                ["acme-prod",      "$402", "$93", "$11", "$8",  "$32", "$546"],
                ["acme-staging",   "$204", "$22", "$2",  "$1",  "$8",  "$237"],
                ["acme-eu-prod",   "$402", "$76", "$14", "$0",  "$32", "$524"],
                ["acme-dev",       "$0 (paused)", "$2", "$0", "$0", "$1", "$3"],
                ["embeddings-lab", "$126", "$8",  "$1",  "$30", "$4",  "$169"],
                ["acme-sandbox",   "$8",   "$1",  "$0",  "$0",  "$1",  "$10"],
              ].map(r => r.map((c, j) => (
                <span style={{ fontFamily: j === 0 ? "var(--as-font-mono)" : "var(--as-font-mono)", fontSize: j === 0 ? 12 : 11, color: j === 0 ? "var(--as-text-primary)" : j === r.length - 1 ? "var(--as-text-primary)" : "var(--as-text-secondary)" }}>{c}</span>
              )))}
            />
          </Card>

          <Card title="Metered units · all clusters" subtitle="raw counters · before $-conversion" pad={false}>
            <div>
              {[
                ["queries",                   "48.2M", series, "per 1k · $0.012"],
                ["vector distance comp.",     "312M",  series.map(v => v * 1.6), "per 1M · $0.04"],
                ["embedding API calls",       "86k",   series.map(v => v * 0.4 + 10), "pass-through cost"],
                ["WAL bytes",                 "12.4 GB", series.map(v => v * 0.8), "included up to 50 GB"],
                ["storage GB-hours",          "3.42M", series.map(v => v + 2), "per GB-h · $0.0002"],
                ["egress · cross-region",     "0.84 GB", series.map(v => v * 0.2 + 5), "per GB · $0.09"],
              ].map(([k, total, line, note], i) => (
                <div key={k} style={{ display: "grid", gridTemplateColumns: "1fr auto 130px", alignItems: "center", gap: 14, padding: "10px 16px", borderBottom: i < 5 ? "1px solid var(--as-line-faint)" : 0 }}>
                  <div>
                    <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-primary)" }}>{k}</div>
                    <div style={{ fontSize: 11, color: "var(--as-text-tertiary)" }}>{note}</div>
                  </div>
                  <div style={{ fontFamily: "var(--as-font-display)", fontSize: 18, fontWeight: 500 }}>{total}</div>
                  <MiniBars data={line.slice(-24)} w={130} h={24} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </OrgShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
