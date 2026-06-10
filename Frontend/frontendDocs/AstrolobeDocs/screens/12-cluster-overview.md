# 12 · Cluster overview

> Status strip (shape, region, LSN, uptime, last backup). Two KPI rows — golden signals up top, *Astrolabe signals* (compaction queue, embed queue, WAL fsync p99, memtables, files-per-tier) below. Recent slow queries + recent schema changes at the bottom.

| | |
|---|---|
| **Section** | Cluster — daily surface |
| **Component** | `ClusterOverview` |
| **Source file** | [`stage4-all-cluster-obs.jsx`](../../stage4-all-cluster-obs.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

What experienced operators actually watch. The second KPI row is deliberately LL-native, not Postgres-native.

## Components & tokens used

`ClusterShell` · `KPI` · `Sparkline` · `MiniBars` · `DataTable` · `as-chip--success`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function ClusterOverview() {
  const qpsSeries = [62, 70, 78, 82, 78, 84, 90, 88, 86, 92, 94, 98, 96, 88, 86, 90];
  const latSeries = [28, 31, 32, 30, 33, 35, 34, 36, 38, 35, 32, 34, 36, 38, 40, 32];
  return (
    <ClusterShell active="overview" crumbs={["acme-prod", "Overview"]}>
      <div style={{ flex: 1, padding: "20px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Status strip */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 14px", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)" }}>
          <span className="as-chip as-chip--success"><span className="as-chip-dot" /> running</span>
          <span style={{ fontSize: 13 }}><span style={{ color: "var(--as-text-tertiary)" }}>shape</span> Prod-M · 16/64 · 2 TB io2</span>
          <span style={{ width: 1, height: 16, background: "var(--as-line)" }} />
          <span style={{ fontSize: 13 }}><span style={{ color: "var(--as-text-tertiary)" }}>region</span> AWS us-west-2 · az1</span>
          <span style={{ width: 1, height: 16, background: "var(--as-line)" }} />
          <span style={{ fontSize: 13, fontFamily: "var(--as-font-mono)" }}><span style={{ color: "var(--as-text-tertiary)" }}>lsn</span> 0x7F4B91A2</span>
          <span style={{ width: 1, height: 16, background: "var(--as-line)" }} />
          <span style={{ fontSize: 13 }}><span style={{ color: "var(--as-text-tertiary)" }}>uptime</span> 18d 4h</span>
          <span style={{ flex: 1 }} />
          <span style={{ fontSize: 12, color: "var(--as-text-tertiary)" }}>last backup 02:00 PT · 11h ago</span>
          <button className="as-btn as-btn--secondary as-btn--sm">Snapshot now</button>
        </div>

        {/* Golden signals */}
        <div>
          <div className="as-eyebrow" style={{ marginBottom: 8 }}>Golden signals · last hour</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
            <Card title="Query latency" subtitle="p50 / p95 / p99" pad>
              <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginBottom: 6 }}>
                <span style={{ fontFamily: "var(--as-font-display)", fontSize: 28, fontWeight: 500 }}>32<span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-tertiary)" }}> ms</span></span>
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>p95 84 · p99 118</span>
              </div>
              <Sparkline data={latSeries} w={260} h={36} />
            </Card>
            <Card title="Throughput" subtitle="QPS · by status" pad>
              <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginBottom: 6 }}>
                <span style={{ fontFamily: "var(--as-font-display)", fontSize: 28, fontWeight: 500 }}>84<span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-tertiary)" }}> /s</span></span>
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-success)" }}>99.6% ok</span>
              </div>
              <MiniBars data={qpsSeries} w={260} h={36} />
            </Card>
            <Card title="Error rate" subtitle="last hour" pad>
              <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginBottom: 6 }}>
                <span style={{ fontFamily: "var(--as-font-display)", fontSize: 28, fontWeight: 500 }}>0.4<span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-tertiary)" }}>%</span></span>
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-warn)" }}>+ 0.1pt</span>
              </div>
              <Sparkline data={[0.2, 0.3, 0.2, 0.4, 0.3, 0.5, 0.3, 0.4, 0.6, 0.4, 0.3, 0.4, 0.4, 0.5, 0.4, 0.4]} w={260} h={36} color="var(--as-warn)" />
            </Card>
            <Card title="Saturation" subtitle="cpu · mem · buffer pool" pad>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                {[["CPU", "42%", 42], ["Memory", "61%", 61], ["Buffer pool hit", "94%", 94], ["Disk", "22%", 22]].map(([k, v, pct]) => (
                  <div key={k} style={{ display: "grid", gridTemplateColumns: "70px 1fr 36px", alignItems: "center", gap: 8 }}>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 10, color: "var(--as-text-tertiary)", letterSpacing: 0 }}>{k}</span>
                    <div style={{ height: 4, background: "var(--as-line-faint)", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: pct > 80 ? "var(--as-warn)" : "var(--as-accent)" }} />
                    </div>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, textAlign: "right" }}>{v}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* LL signals */}
        <div>
          <div className="as-eyebrow" style={{ marginBottom: 8 }}>Astrolabe signals · what experienced operators watch</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12 }}>
            <KPI label="compaction queue" value="2" unit="files" delta="L1 → L2 · 80%" tone="neutral" />
            <KPI label="embed queue" value="0" unit="jobs" delta="caught up" tone="up" />
            <KPI label="WAL fsync · p99" value="3.2" unit="ms" delta="↓ 0.4 vs hour" tone="up" />
            <KPI label="memtables" value="3" unit="files · 41 MB" delta="next flush ~ 12 min" tone="neutral" />
            <KPI label="files / tier" value="L0:4 L1:8 L2:12" delta="warm: 86%" tone="neutral" />
          </div>
        </div>

        {/* Bottom row — recent slow + recent schema */}
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
          <Card title="Recent slow queries" subtitle="threshold 1s · click for plan" pad={false} right={<button className="as-btn as-btn--ghost as-btn--sm">All →</button>}>
            <DataTable
              cols={["When", "Hash", "Duration", "Query (truncated)"]}
              rows={[
                ["6m ago",  "q_8a3f12", "2.41 s", "WITH ranked AS (SELECT id, body <-> EMBED($1) AS d, ts_rank(...) ..."],
                ["18m ago", "q_d1ee44", "1.82 s", "SELECT u.id, COUNT(*) FROM users u JOIN PATH (u -[author]-> docu..."],
                ["31m ago", "q_8a3f12", "1.34 s", "WITH ranked AS (SELECT id, body <-> EMBED($1) AS d, ts_rank(...) ..."],
                ["44m ago", "q_2bc903", "1.12 s", "SELECT * FROM documents WHERE title MATCH 'q4 close' ORDER BY ..."],
                ["52m ago", "q_a1109b", "1.08 s", "EXPLAIN ANALYZE SELECT id, body FROM documents WHERE team = $1..."],
              ].map(([w, h, d, q]) => [
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{w}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-accent)" }}>{h}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-warn)" }}>{d}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 460, display: "block" }}>{q}</span>,
              ])}
            />
          </Card>

          <Card title="Recent schema changes" subtitle="from cluster audit log" pad={false}>
            {[
              ["ALTER TABLE documents ADD COLUMN body_embedding_v2", "sasha · 8m ago"],
              ["CREATE INDEX idx_documents_team ON documents (team)", "ravi · 38m ago"],
              ["ALTER COLUMN body_embedding ADD MIGRATION TO MODEL …", "sasha · 1h ago"],
              ["CREATE POLICY tenant_isolation ON sessions", "devon · 4h ago"],
              ["CREATE TABLE audit_log_partition_2026_11", "system · 9h ago"],
              ["ALTER TABLE users ADD ROW REF org_id → organizations", "maya · 1d ago"],
            ].map(([t, by], i) => (
              <div key={i} style={{ padding: "10px 16px", borderBottom: i < 5 ? "1px solid var(--as-line-faint)" : 0, fontSize: 12 }}>
                <div style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t}</div>
                <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 10, color: "var(--as-text-tertiary)", marginTop: 2 }}>{by}</div>
              </div>
            ))}
          </Card>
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
