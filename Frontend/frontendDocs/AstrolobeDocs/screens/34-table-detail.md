# 34 · Table detail

> Tab row (Overview · Indexes · Columns · RLS · Sample · Stats · Files). 5 KPIs (rows, files-per-tier, on-disk, embed queue, recall). Columns table on the left; indexes (5) + per-file recall MiniBars on the right.

| | |
|---|---|
| **Section** | Database / table / object |
| **Component** | `TableDetail` |
| **Source file** | [`stage4-all-l3.jsx`](../../stage4-all-l3.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

One table, four modalities. HNSW pages, FST + posting lists, CSR adjacency, and column chunks coexist in single LL files.

## Components & tokens used

`ClusterShell` · `KPI` · `DataTable` · `MiniBars` · `as-chip--rel/vec/txt/gph`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function TableDetail() {
  return (
    <ClusterShell active="databases" crumbs={["acme-prod", "orders-prod", "documents"]}>
      <PageHeader
        eyebrow="orders-prod.documents · last compacted 18m ago"
        title="documents"
        sub="One table, four modalities. Unified file format: HNSW pages, FST + posting lists, CSR adjacency, and column chunks coexist in single files."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="ext" sz={13} /> Open in workbench</button>
          <button className="as-btn as-btn--secondary as-btn--sm">Schema diff</button>
          <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="more" sz={14} /></button>
        </>}
      />

      <div style={{ display: "flex", gap: 0, padding: "0 28px", borderBottom: "1px solid var(--as-line)" }}>
        {["Overview", "Indexes", "Columns", "RLS", "Sample", "Stats", "Files · 24"].map((t, i) => (
          <div key={t} style={{
            padding: "10px 14px", fontSize: 13,
            color: i === 0 ? "var(--as-text-primary)" : "var(--as-text-tertiary)",
            borderBottom: i === 0 ? "2px solid var(--as-accent)" : "2px solid transparent",
            marginBottom: -1, cursor: "pointer", fontFamily: i === 0 ? "var(--as-font-sans)" : "var(--as-font-sans)",
          }}>{t}</div>
        ))}
      </div>

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* KPI row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12 }}>
          <KPI label="rows" value="8,420" delta="+ 312 / 24h" tone="up" />
          <KPI label="files · tiers" value="24" delta="L0:4 L1:8 L2:12" tone="neutral" />
          <KPI label="on disk" value="218" unit="MB" delta="embedding 71%" tone="neutral" />
          <KPI label="embed queue" value="0" unit="jobs" delta="caught up" tone="up" />
          <KPI label="recall · footer est" value="0.97" delta="median across files" tone="neutral" />
        </div>

        {/* Two-col body */}
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, flex: 1, minHeight: 0 }}>
          <CardL title="Columns" subtitle="9 columns · 5 indexed · 1 EMBED FROM" pad={false}>
            <DataTable
              cols={["name", "type", "index", "stats"]}
              rows={[
                ["id",            "uuid · PK",                          "B-tree",                "distinct: 8,420 · null 0"],
                ["title",         "text",                                "FST + positions",       "distinct: 8,202 · avg 42 chars"],
                ["body",          "text",                                "FST · HNSW · positions","distinct: 8,418 · avg 1,840 chars"],
                ["body_embed",    "vector(1536) · EMBED FROM body",      "HNSW m=32 · int8",      "queue 0 · cache 94%"],
                ["body_embed_v2", "vector(512) · MIGRATION · in flight", "HNSW m=24 · int8",      "queue 412 · 76%"],
                ["author_node",   "ROW REF users.id",                    "CSR fwd + rev",         "1,402 distinct authors"],
                ["team",          "varchar(32)",                         "B-tree · zone-map",     "12 distinct"],
                ["tenant_id",     "varchar(32)",                         "B-tree · zone-map",     "8 distinct"],
                ["created_at",    "timestamptz",                         "B-tree · zone-map",     "min 2023-01-04 · max now"],
              ].map(([n, t, idx, s]) => [
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5 }}>{n}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{t}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: idx.includes("HNSW") ? "var(--as-modal-vector)" : idx.includes("FST") ? "var(--as-modal-text)" : idx.includes("CSR") ? "var(--as-modal-graph)" : "var(--as-modal-relational)" }}>{idx}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{s}</span>,
              ])}
            />
          </CardL>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, minHeight: 0 }}>
            <CardL title="Indexes · 5">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  ["HNSW · body_embed",   "vec", "m=32 · ef_c=200 · int8 quant · 142 MB", 0.97],
                  ["FST + posting · body","txt", "positions on · top-K aux", null],
                  ["FST + posting · title","txt","positions on", null],
                  ["CSR · author_node",   "gph", "fwd + rev · bloom on rev", null],
                  ["B-tree · created_at", "rel", "zone-map · partial: not null", null],
                ].map(([n, m, sub, recall], i) => (
                  <div key={i} style={{ padding: "10px 12px", border: "1px solid var(--as-line-faint)", borderRadius: "var(--as-radius-sm)", background: "var(--as-surface-2)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className={`as-chip as-chip--${m}`} style={{ fontSize: 9, padding: "0 5px", height: 14 }}>{m.toUpperCase()}</span>
                      <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12 }}>{n}</span>
                      <span style={{ flex: 1 }} />
                      {recall != null && <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>recall@10 {recall}</span>}
                    </div>
                    <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 10.5, color: "var(--as-text-tertiary)", marginTop: 4 }}>{sub}</div>
                  </div>
                ))}
              </div>
            </CardL>

            <CardL title="Per-file recall distribution" subtitle="from file footers · informs the cost model">
              <MiniBars data={[0.94, 0.95, 0.96, 0.96, 0.97, 0.97, 0.98, 0.97, 0.96, 0.97, 0.98, 0.97].map(v => v * 100)} w={320} h={50} color="var(--as-modal-vector)" />
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", marginTop: 6 }}>
                <span>L0</span><span>L1</span><span>L2</span>
              </div>
            </CardL>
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
