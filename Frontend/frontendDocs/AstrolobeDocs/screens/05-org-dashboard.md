# 05 · Org dashboard

> Eyebrow with the local time, headline with the italic clause, 4 KPIs, the cluster grid on the left, alerts + recent activity stacked on the right.

| | |
|---|---|
| **Section** | Organization scope |
| **Component** | `OrgDashboard` |
| **Source file** | [`stage4-all-org.jsx`](../../stage4-all-org.jsx) |
| **Shell** | OrgShell |
| **Artboard size** | 1280 × 800 |

## Purpose

What an org operator sees first thing in the morning. Designed so a quiet day looks quiet — alerts are surfaced, but nothing is invented to fill space.

## Components & tokens used

`OrgShell` · `PageHeader (inline)` · `KPI` · `DataTable` · `as-chip--success` · `as-chip--warn`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function OrgDashboard() {
  const clusters = [
    ["acme-prod",     "AWS · us-west-2", "running",    "32 ms / 0.4%",  "84 QPS",  "218 MB",  null],
    ["acme-staging",  "AWS · us-west-2", "running",    "41 ms / 0.0%",  "12 QPS",  "62 MB",   null],
    ["acme-eu-prod",  "AWS · eu-west-1", "upgrading",  "—",             "—",       "180 MB",  "minor upgrade · 38s left"],
    ["acme-dev",      "AWS · us-east-1", "paused",     "—",             "—",       "14 MB",   null],
  ];

  return (
    <OrgShell active="dashboard" crumbs={["acme", "Dashboard"]}>
      <div style={{ flex: 1, padding: "20px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
          <div style={{ flex: 1 }}>
            <div className="as-eyebrow">acme · Tuesday 14:22 PT</div>
            <h1 style={{ margin: "4px 0 0", fontFamily: "var(--as-font-display)", fontSize: 28, fontWeight: 500, letterSpacing: "-0.018em" }}>
              Quiet across the fleet.&nbsp;
              <em style={{ fontFamily: "var(--as-font-editorial)", fontStyle: "italic", fontWeight: 400, color: "var(--as-text-secondary)" }}>
                one upgrade in flight.
              </em>
            </h1>
          </div>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="plus" sz={13} /> Invite member</button>
          <button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> New cluster</button>
        </div>

        {/* KPI row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          <KPI label="Clusters" value="4" delta="3 running · 1 paused" tone="neutral" />
          <KPI label="Active alerts" value="1" delta="upgrade · acme-eu-prod" tone="neutral" />
          <KPI label="QPS · org" value="96" unit="/s" delta="↑ 4% vs 24h" tone="up" />
          <KPI label="MTD spend" value="$2,840" delta="on track · $4,180 forecast" tone="neutral" />
        </div>

        {/* Two-col body */}
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, flex: 1, minHeight: 0 }}>
          {/* Cluster grid */}
          <Card title="Cluster health" subtitle="last 1h · click a row to drill in" pad={false} right={
            <div style={{ display: "flex", gap: 6 }}>
              <button className="as-btn as-btn--ghost as-btn--sm">All</button>
              <button className="as-btn as-btn--ghost as-btn--sm">Production</button>
            </div>
          }>
            <DataTable
              cols={["Cluster", "Region", "State", "p95 / errors", "QPS", "Storage", ""]}
              rows={clusters.map(([n, r, s, lat, q, st, msg]) => [
                <span style={{ fontFamily: "var(--as-font-mono)" }}>{n}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{r}</span>,
                <span className={`as-chip ${s === "running" ? "as-chip--success" : s === "upgrading" ? "as-chip--warn" : ""}`}>
                  <span className="as-chip-dot" /> {s}
                </span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: lat === "—" ? "var(--as-text-tertiary)" : "var(--as-text-primary)" }}>{lat}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: q === "—" ? "var(--as-text-tertiary)" : "var(--as-text-primary)" }}>{q}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{st}</span>,
                msg
                  ? <span className="as-chip as-chip--warn" style={{ fontSize: 10 }}>{msg}</span>
                  : <Ico n="chev_r" sz={12} c="" />,
              ])}
            />
          </Card>

          {/* Activity + alert */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0 }}>
            <Card title="Active alerts" subtitle="severity-ordered · 1 active">
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "2px 0" }}>
                <span style={{ color: "var(--as-warn)", marginTop: 2 }}><Ico n="alert" sz={14} /></span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: "var(--as-text-primary)" }}>Minor upgrade running on <span style={{ fontFamily: "var(--as-font-mono)" }}>acme-eu-prod</span></div>
                  <div style={{ fontSize: 11, color: "var(--as-text-tertiary)", marginTop: 3, fontFamily: "var(--as-font-mono)" }}>started 4m ago · ~ 38s remaining · auto-applied window</div>
                </div>
                <button className="as-btn as-btn--ghost as-btn--sm">Open →</button>
              </div>
            </Card>

            <Card title="Recent activity" subtitle="sourced from org audit log" pad={false}>
              <div>
                {[
                  ["ALTER TABLE documents ADD COLUMN body_embedding_v2", "sasha · 8 min ago", "acme-prod", "schema"],
                  ["Granted role analyst to maya@acme.io", "sasha · 32 min ago", "acme-prod", "grant"],
                  ["Backup completed · 1.4 GB", "system · 2h ago",   "acme-prod", "backup"],
                  ["Invited devon@acme.io as Cluster Operator", "sasha · 6h ago", "—", "invite"],
                  ["Config change · max_connections 1000 → 1500", "ravi · 9h ago", "acme-eu-prod", "config"],
                ].map(([t, by, where, kind], i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 12, padding: "8px 16px", borderBottom: i < 4 ? "1px solid var(--as-line-faint)" : 0, fontSize: 12 }}>
                    <span className="as-chip" style={{ textTransform: "lowercase", fontSize: 10, padding: "0 6px" }}>{kind}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--as-text-primary)" }}>{t}</div>
                      <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 10, color: "var(--as-text-tertiary)" }}>{by} · {where}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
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
