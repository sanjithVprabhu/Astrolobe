# 30 · Operations — compactions, vacuum, MVCC, GDPR

> Four KPIs (compactions queued, dead-tuple %, last checkpoint, oldest MVCC snapshot). Compactions table on the left. Quick actions + a warn-bordered Force-rewrite (right-to-erasure) panel on the right.

| | |
|---|---|
| **Section** | Cluster — operations |
| **Component** | `Operations` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

The control surface for what's normally hidden. Trigger compactions. Run vacuum. Force-rewrite for right-to-erasure.

## Components & tokens used

`ClusterShell` · `KPI` · `DataTable` · `as-btn--secondary` · `as-btn--destructive` · `as-warn`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Operations() {
  return (
    <ClusterShell active="ops" crumbs={["acme-prod", "Operations"]}>
      <PageHeader
        eyebrow="deep internals · compactions · vacuum · MVCC · GDPR"
        title="Operations"
        sub="The control surface for what's normally hidden. Trigger compactions. Run vacuum. Force-rewrite for right-to-erasure."
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          <KPI label="Compactions · queued" value="2" unit="files" delta="L1 → L2 · 80%" tone="neutral" />
          <KPI label="Vacuum · dead-tuple" value="3.2" unit="%" delta="oldest active txn · 12 min" tone="neutral" />
          <KPI label="Checkpoints · last" value="4 min" delta="every 5 min or 1 GB WAL" tone="neutral" />
          <KPI label="MVCC · oldest snapshot" value="0x7F4A11" delta="held by analyst_ro · 12 min" tone="neutral" />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }}>
          <Card2 title="Compactions · live" subtitle="_system.compactions · tiered policy" pad={false}>
            <DataTable
              cols={["id", "Table", "src → dst", "Throughput", "Progress", "Started"]}
              rows={[
                ["c_8214", "documents",      "L1 → L2", "62 MB/s",  "82%",  "11 min ago"],
                ["c_8213", "audit_log",      "L2 → L3", "—",        "queued","—"],
                ["c_8212", "embeddings_v2",  "L0 → L1", "—",        "queued","—"],
              ].map(r => r.map(c => <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{c}</span>))}
            />
            <div style={{ padding: "12px 16px", borderTop: "1px solid var(--as-line-faint)", fontSize: 11.5, color: "var(--as-text-secondary)" }}>
              <span style={{ color: "var(--as-text-tertiary)" }}>policy:</span> tiered · 4× size ratio · max-overlapping 8 · write-amp ~ 5× (HNSW-tuned)
            </div>
          </Card2>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Card2 title="Quick actions">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button className="as-btn as-btn--secondary as-btn--sm">Force checkpoint</button>
                <button className="as-btn as-btn--secondary as-btn--sm">Vacuum all</button>
                <button className="as-btn as-btn--secondary as-btn--sm">Reindex (selected)</button>
                <button className="as-btn as-btn--secondary as-btn--sm">Stage file-format migrate</button>
              </div>
            </Card2>
            <Card2 title="Force-rewrite · GDPR" subtitle="urgent-deletion path · gated" style={{ borderColor: "var(--as-warn)" }}>
              <p style={{ margin: 0, fontSize: 12, color: "var(--as-text-secondary)", lineHeight: 1.55 }}>
                <span style={{ color: "var(--as-text-primary)" }}>FORCE REWRITE</span> rebuilds files to physically remove tombstoned rows immediately, before next compaction. Used for right-to-erasure requests with regulatory deadlines.
              </p>
              <div className="as-input as-input--sm" style={{ marginTop: 10 }}>
                <input placeholder="table · users WHERE id IN (...)" />
              </div>
              <button className="as-btn as-btn--destructive as-btn--sm" style={{ marginTop: 10 }}>
                Stage FORCE REWRITE …
              </button>
            </Card2>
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
