# 22 · Embedding migration

> In-flight migration card: 32px display progress count, dual-read window guidance, source-write doubling cost. Throughput MiniBars on the right. History table beneath shows completed + aborted migrations from the last 90 days.

| | |
|---|---|
| **Section** | Cluster — AI lifecycle |
| **Component** | `EmbeddingMigration` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Dual-read backfill. The system owns the doubling-on-write window so applications never see torn embeddings.

## Components & tokens used

`ClusterShell` · `MiniBars` · `DataTable` · `as-shadow-glow` · `as-btn--destructive`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function EmbeddingMigration() {
  return (
    <ClusterShell active="migration" crumbs={["acme-prod", "Embedding migration"]}>
      <PageHeader
        eyebrow="dual-read · spec part XIII · the system-owned promise"
        title="Embedding migration"
        sub="Add a target column, backfill, dual-read until equivalent, drop the source. The system handles double-embedding on writes."
        right={<button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> Start migration</button>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* In-flight */}
        <Card2 title="In-flight · documents.body_embedding" subtitle="text-3-small@v1 → text-3-large@v1 · started 2h 12m ago">
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 24 }}>
            <div>
              {/* big progress */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontFamily: "var(--as-font-display)", fontSize: 32, fontWeight: 500, letterSpacing: "-0.018em" }}>6,420 <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 13, color: "var(--as-text-tertiary)" }}>/ 8,420 rows</span></span>
                  <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 13, color: "var(--as-text-secondary)" }}>76% · ETA 38 min</span>
                </div>
                <div style={{ height: 6, background: "var(--as-line-faint)", borderRadius: 3, overflow: "hidden", marginTop: 8 }}>
                  <div style={{ width: "76%", height: "100%", background: "var(--as-accent)" }} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 16px", fontSize: 12.5, alignItems: "baseline" }}>
                {[
                  ["Source", "text-3-small@v1 · 512d"],
                  ["Target", "text-3-large@v1 · 1536d · index size will ~3× source"],
                  ["Mode", "deferred · backfill priority high (workers prioritized)"],
                  ["Throughput", "210 jobs/s · 6 workers"],
                  ["Errors so far", "0 transient · 0 hard"],
                  ["Source-write doubling", "84 doubles in last hour · ~ $0.42 in API cost"],
                  ["Started by", "sasha · approved via HITL queue"],
                ].map(([k, v]) => (
                  <React.Fragment key={k}>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{k}</span>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-text-secondary)" }}>{v}</span>
                  </React.Fragment>
                ))}
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--as-line-faint)" }}>
                <button className="as-btn as-btn--ghost as-btn--sm">Pause</button>
                <button className="as-btn as-btn--ghost as-btn--sm">Accelerate (+ workers)</button>
                <span style={{ flex: 1 }} />
                <button className="as-btn as-btn--destructive as-btn--sm">Abort · drop v2 column</button>
                <button className="as-btn as-btn--primary as-btn--sm" disabled style={{ opacity: 0.4 }}>Complete · drop v1</button>
              </div>
            </div>

            <div style={{ padding: 14, border: "1px solid var(--as-line-faint)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-2)" }}>
              <div className="as-eyebrow" style={{ marginBottom: 8 }}>Backfill progress · 24h</div>
              <MiniBars data={[80,120,180,210,220,240,260,260,250,240,220,220,210,210]} w={300} h={80} />
              <div style={{ fontSize: 11.5, color: "var(--as-text-secondary)", marginTop: 12, lineHeight: 1.55 }}>
                Dual-read window starts when backfill hits <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-primary)" }}>100%</span>. We recommend at least <span style={{ color: "var(--as-text-primary)" }}>7 days</span> of dual-read to catch any divergence before dropping the source.
              </div>
            </div>
          </div>
        </Card2>

        <Card2 title="History · last 90 days" pad={false}>
          <DataTable
            cols={["Column", "From → to", "Status", "Started", "Elapsed", "By"]}
            rows={[
              ["memos.body_embedding",    "ada-002 → text-3-large",     "completed", "2026-10-18", "12d 4h", "sasha"],
              ["tickets.summary_embedding","ada-002 → text-3-large",     "completed", "2026-10-04", "8d 22h",  "ravi"],
              ["contracts.clause_embedding","local/e5-base → bge-large", "completed", "2026-09-18", "2d 4h",   "devon"],
              ["legacy.title_embedding",  "ada-002 → text-3-small",     "aborted",   "2026-09-02", "2h 12m",  "sasha"],
            ].map(([c, ft, st, s, el, by]) => [
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5 }}>{c}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{ft}</span>,
              <span className={`as-chip ${st === "completed" ? "as-chip--success" : "as-chip--critical"}`}>{st}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{s}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{el}</span>,
              <span style={{ fontSize: 12 }}>{by}</span>,
            ])}
          />
        </Card2>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
