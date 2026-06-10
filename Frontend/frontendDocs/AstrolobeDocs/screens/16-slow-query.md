# 16 · Slow query detail

> Two columns. Left: full query text, parameter values (PII-masked for column-grant), telemetry table (planning time, exec, rows examined, MVCC-filtered, peak mem, spill, buffer pool, vector dist comp, etc.). Right: auto-diagnosis (why it was slow), system state at execution, recommended fix.

| | |
|---|---|
| **Section** | Cluster — observability |
| **Component** | `SlowQuery` |
| **Source file** | [`stage4-all-cluster-obs.jsx`](../../stage4-all-cluster-obs.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

A single slow query, fully explained. The recommended-fix card turns this from a diagnostic into a working session.

## Components & tokens used

`ClusterShell` · `as-block-code` · `DataTable` · `as-chip--critical`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function SlowQuery() {
  return (
    <ClusterShell active="slow" crumbs={["acme-prod", "Slow queries", "q_8a3f12 · 2.41 s"]}>
      <PageHeader
        eyebrow="threshold 1s · 142 slow queries · last 24h"
        title="Slow query · q_8a3f12"
        sub="Detail view from the slow-query log. Plan, parameter values (PII-masked), system state at execution, telemetry."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="ext" sz={13} /> Open in workbench</button>
          <button className="as-btn as-btn--secondary as-btn--sm"><Ico n="download" sz={13} /> JSON lines</button>
        </>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1.5fr 1fr", minHeight: 0 }}>
        <div style={{ overflow: "auto", padding: "16px 28px", display: "flex", flexDirection: "column", gap: 14 }}>
          <Card title="Full text" subtitle="0x7F4B91 · 2026-11-09 14:22:08 UTC · user sasha · db orders-prod">
            <div className="as-block-code" style={{ padding: "12px 14px", fontSize: 12, lineHeight: 1.55 }}>
<pre style={{ margin: 0 }}>{`WITH ranked AS (
  SELECT id, body <-> EMBED($1, $2) AS dist,
         ts_rank(body, $1) AS fts, author_node
  FROM documents
  WHERE created_at > now() - interval $3
)
SELECT r.id, d.title, r.dist, r.fts, a.team
FROM ranked r
JOIN documents d ON d.id = r.id
JOIN PATH (d -[author]-> a) ON a.id = r.author_node
WHERE a.team = $4
ORDER BY r.dist ASC
LIMIT 10;`}</pre>
            </div>
            <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, fontSize: 11.5 }}>
              {[
                ["$1", "'exposure netting' · text"],
                ["$2", "'oai/text-3-large@v1' · model ref"],
                ["$3", "'30 days' · interval"],
                ["$4", "*** · masked (column-grant on users.team)"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", gap: 8, padding: "6px 8px", border: "1px solid var(--as-line-faint)", borderRadius: "var(--as-radius-xs)", background: "var(--as-surface-2)" }}>
                  <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-tertiary)" }}>{k}</span>
                  <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-secondary)" }}>{v}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Telemetry" subtitle="per-query record · _system.recent_queries">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 12 }}>
              {[
                ["planning time", "1.4 ms"],
                ["execution time", "2.41 s"],
                ["rows examined", "412,840"],
                ["rows returned", "10"],
                ["rows MVCC-filtered", "1,902"],
                ["peak memory", "248 MB"],
                ["spill bytes", "82 MB"],
                ["buffer pool hits / misses", "82% / 18%"],
                ["files scanned / pruned", "12 / 8"],
                ["vector dist computations", "1.42 M"],
                ["text posting decode bytes", "8.4 MB"],
                ["graph edges traversed", "1,410"],
                ["embedding cache hits", "0%"],
                ["embedding API calls / latency", "1 · 1,840 ms ⚠"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--as-line-faint)" }}>
                  <span style={{ color: "var(--as-text-tertiary)" }}>{k}</span>
                  <span style={{ fontFamily: "var(--as-font-mono)", color: v.includes("⚠") ? "var(--as-warn)" : "var(--as-text-primary)" }}>{v}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <aside style={{ borderLeft: "1px solid var(--as-line)", padding: "16px 22px", overflow: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
          <Card title="Why was this slow?" subtitle="auto-diagnosis from plan + telemetry">
            <ol style={{ margin: 0, paddingLeft: 18, color: "var(--as-text-primary)", fontSize: 12.5, lineHeight: 1.7 }}>
              <li><span style={{ color: "var(--as-warn)" }}>Cold embedding cache</span> — one synchronous <span style={{ fontFamily: "var(--as-font-mono)" }}>EMBED()</span> call took 1,840 ms. Total query was 2,410 ms.</li>
              <li><span style={{ color: "var(--as-warn)" }}>Spill</span> — sort needed 82 MB on disk. Bumping <span style={{ fontFamily: "var(--as-font-mono)" }}>work_mem</span> from 256→512 MB would keep it in RAM.</li>
              <li>HNSW search itself was fine: 488 candidates, 22 ms, recall 0.97.</li>
            </ol>
          </Card>

          <Card title="System state · 14:22:08">
            <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11.5 }}>
              {[
                ["CPU", "62% (3 cores saturated)"],
                ["Memory pressure", "moderate"],
                ["Concurrent queries", "31"],
                ["Compactions running", "1 · L1 → L2"],
                ["Embedding queue", "12 pending"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", borderBottom: "1px solid var(--as-line-faint)" }}>
                  <span style={{ color: "var(--as-text-tertiary)" }}>{k}</span>
                  <span style={{ fontFamily: "var(--as-font-mono)" }}>{v}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Recommended fix">
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--as-text-secondary)", lineHeight: 1.55 }}>
              Embed the query once at the application edge and pass the vector — or warm the cache with a recent query. The embedding API hop is half of this query's runtime.
            </p>
            <button className="as-btn as-btn--primary as-btn--sm" style={{ marginTop: 10 }}>Open embedding cache stats →</button>
          </Card>
        </aside>
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// C6 · METRICS & DASHBOARDS
// =========================================================================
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

// =========================================================================
// C7 · LOGS VIEWER
// =========================================================================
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

// =========================================================================
// C8 · SYSTEM TABLES EXPLORER
// =========================================================================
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

window.SA.screens = Object.assign(window.SA.screens || {}, {
  ClusterOverview, Workbench, ExplainVisualizer, QueryStats, SlowQuery, Metrics, Logs, SystemTables,
});

```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
