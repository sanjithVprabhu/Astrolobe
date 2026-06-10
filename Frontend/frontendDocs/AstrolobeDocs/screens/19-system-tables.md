# 19 · System tables explorer

> Left rail: every `_system.*` table with a one-line purpose. Right: chosen table's docs, a sample SQL, and a DataTable preview.

| | |
|---|---|
| **Section** | Cluster — observability |
| **Component** | `SystemTables` |
| **Source file** | [`stage4-all-cluster-obs.jsx`](../../stage4-all-cluster-obs.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Everything observable is queryable. The console is just a view; the engine is the source of truth.

## Components & tokens used

`ClusterShell` · `as-block-code` · `DataTable` · `as-chip`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function SystemTables() {
  return (
    <ClusterShell active="system-tables" crumbs={["acme-prod", "_system.*", "_system.compactions"]}>
      <PageHeader
        eyebrow="_system schema · 28 tables · queryable like any other table"
        title="System tables"
        sub="Everything observable is queryable. The console is just a view; the engine is the source of truth."
        right={<button className="as-btn as-btn--secondary as-btn--sm"><Ico n="ext" sz={13} /> Open in workbench</button>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "260px 1fr", minHeight: 0 }}>
        <aside style={{ borderRight: "1px solid var(--as-line)", padding: "14px 12px", overflow: "auto" }}>
          <div className="as-input as-input--sm" style={{ marginBottom: 12 }}>
            <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
            <input placeholder="filter…" />
          </div>
          {[
            ["compactions", true,  "ongoing & recent · queue & throughput"],
            ["embedding_jobs", false, "job queue per model"],
            ["model_registry", false, "models & dimensions"],
            ["query_stats",  false, "aggregated per hash · pg_stat_statements"],
            ["recent_queries", false, "last 10k queries · raw"],
            ["wal_status",   false, "LSN · group commit · fsync"],
            ["buffer_pool_stats", false, "hit rate per component"],
            ["connections", false, "active + idle"],
            ["locks",       false, "current lock holders"],
            ["transactions", false, "open transactions · MVCC tip"],
            ["files",       false, "every immutable file"],
            ["zone_maps",   false, "per-file zone-map summary"],
            ["bloom_filters", false, "per-file bloom stats"],
            ["tables",      false, "catalog"],
            ["columns",     false, "catalog"],
            ["indexes",     false, "catalog"],
          ].map(([n, a, d]) => (
            <div key={n} style={{ display: "flex", flexDirection: "column", padding: "6px 10px", borderRadius: "var(--as-radius-sm)", background: a ? "var(--as-surface-2)" : "transparent", color: a ? "var(--as-text-primary)" : "var(--as-text-secondary)" }}>
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12 }}>_system.{n}</span>
              <span style={{ fontSize: 10.5, color: "var(--as-text-tertiary)", marginTop: 1 }}>{d}</span>
            </div>
          ))}
        </aside>

        <div style={{ overflow: "auto", padding: "16px 28px" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
            <h2 style={{ margin: 0, fontFamily: "var(--as-font-mono)", fontSize: 20, fontWeight: 500 }}>_system.compactions</h2>
            <span className="as-chip">28 rows</span>
            <span style={{ flex: 1 }} />
            <span className="as-eyebrow" style={{ color: "var(--as-text-tertiary)" }}>refreshed 4s ago</span>
          </div>
          <p style={{ margin: "4px 0 14px", fontSize: 12.5, color: "var(--as-text-secondary)", lineHeight: 1.55 }}>
            Ongoing and recently completed compactions. <span style={{ fontFamily: "var(--as-font-mono)" }}>state ∈ pending · running · done · failed</span>. Tiered compaction has higher read amplification for lower write amplification — fine on HNSW-heavy workloads.
          </p>

          <div className="as-block-code" style={{ padding: "10px 14px", fontSize: 11.5, marginBottom: 14 }}>
<pre style={{ margin: 0 }}><span className="as-tk-com">{`-- sample query`}</span>{`
`}<span className="as-tk-kw">SELECT</span>{` id, table_name, src_tier, dst_tier, state, throughput_mb, started_at
`}<span className="as-tk-kw">FROM</span>{` _system.compactions
`}<span className="as-tk-kw">WHERE</span>{` state = `}<span className="as-tk-str">'running'</span>{` `}<span className="as-tk-kw">OR</span>{` started_at &gt; now() - `}<span className="as-tk-fn">interval</span>{` `}<span className="as-tk-str">'1h'</span>{`
`}<span className="as-tk-kw">ORDER BY</span>{` started_at `}<span className="as-tk-kw">DESC</span>{`;`}</pre>
          </div>

          <DataTable
            cols={["id", "table_name", "src_tier", "dst_tier", "state", "throughput_mb", "src_bytes", "dst_bytes", "started_at"]}
            rows={[
              ["c_8214", "documents",      "L1", "L2", "running", "62 MB/s", "82 MB", "—",     "14:22:11"],
              ["c_8213", "sessions",       "L0", "L1", "done",    "84 MB/s", "44 MB", "44 MB", "14:18:02"],
              ["c_8212", "audit_log",      "L2", "L3", "done",    "52 MB/s", "412 MB", "401 MB","14:02:18"],
              ["c_8211", "documents",      "L0", "L1", "done",    "78 MB/s", "21 MB",  "21 MB", "13:48:12"],
              ["c_8210", "embeddings_v2",  "L1", "L2", "done",    "68 MB/s", "182 MB", "180 MB", "13:31:08"],
            ].map(r => r.map((c, j) => <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: j === 4 ? (c === "running" ? "var(--as-warn)" : "var(--as-success)") : "var(--as-text-secondary)" }}>{c}</span>))}
          />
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
