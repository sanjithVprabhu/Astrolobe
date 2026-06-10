# 37 · Notification center

> Right-side drawer (420px). Filter chip row (All · Alerts · Operations · Announcements). Each row is a tone dot + title + body + when. Unread items get a `--as-surface-2` background.

| | |
|---|---|
| **Section** | Cross-cutting |
| **Component** | `NotificationCenter` |
| **Source file** | [`stage4-all-l3.jsx`](../../stage4-all-l3.jsx) |
| **Shell** | ClusterShell (drawer) |
| **Artboard size** | 1280 × 800 |

## Purpose

One inbox for alerts, ops events, and changelogs. Tone is the dot color: warn / critical / success / info.

## Components & tokens used

`ClusterShell` · `as-shadow-lg` · `as-chip--accent` · `as-warn` · `as-critical` · `as-success`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function NotificationCenter() {
  return (
    <ClusterShell active="overview" crumbs={["acme-prod", "Overview"]}>
      <div style={{ flex: 1, position: "relative", background: "var(--as-bg)" }}>
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)" }} />

        <div style={{
          position: "absolute", top: 0, right: 0, bottom: 0,
          width: 420, background: "var(--as-surface-1)",
          borderLeft: "1px solid var(--as-line-strong)",
          boxShadow: "var(--as-shadow-lg)",
          display: "flex", flexDirection: "column",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 18px", borderBottom: "1px solid var(--as-line)" }}>
            <Ico n="bell" sz={16} />
            <h2 style={{ margin: 0, fontFamily: "var(--as-font-display)", fontSize: 16, fontWeight: 500 }}>Notifications</h2>
            <span className="as-count" style={{ marginLeft: 4 }}>5 new</span>
            <span style={{ flex: 1 }} />
            <button className="as-btn as-btn--ghost as-btn--sm">Mark all read</button>
            <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={13} /></button>
          </div>

          <div style={{ display: "flex", gap: 6, padding: "10px 18px", borderBottom: "1px solid var(--as-line-faint)" }}>
            <span className="as-chip as-chip--accent">All · 18</span>
            <span className="as-chip">Alerts · 1</span>
            <span className="as-chip">Operations · 8</span>
            <span className="as-chip">Announcements · 4</span>
          </div>

          <div style={{ flex: 1, overflow: "auto" }}>
            {[
              ["alert", "warn", "Embedding API latency exceeded threshold", "openai/text-3-large@v1 p99 1,840 ms > 1,500 ms · last 5 min", "6 min ago", true],
              ["op",    "info", "Migration progress · documents.body_embed", "76% complete · ETA 38 min", "12 min ago", true],
              ["op",    "success", "Snapshot completed", "acme-prod · 184 MB · stored to managed bucket", "2 h ago", false],
              ["op",    "success", "Minor upgrade applied", "acme-eu-prod → v1.0.0", "4 h ago", false],
              ["ann",   "info",  "Changelog · v1.0.0", "OTel attributes for embedding spans, new _system.bloom_filters table", "yesterday", false],
              ["op",    "info",  "Compaction · audit_log L2 → L3", "412 MB consolidated · 8 files → 4", "yesterday", false],
              ["alert", "critical", "Failed auth burst", "external_dash · 8 failures in 1 min from 203.0.113.14 — backoff engaged", "2d ago", false],
              ["ann",   "info",  "Planned maintenance · 2026-11-22", "minor upgrade · 30s expected · auto-applied during window", "2d ago", false],
            ].map(([type, tone, title, body, when, unread], i) => (
              <div key={i} style={{
                display: "flex", gap: 12, padding: "14px 18px",
                borderBottom: "1px solid var(--as-line-faint)",
                background: unread ? "var(--as-surface-2)" : "transparent",
              }}>
                <span style={{
                  width: 8, height: 8, marginTop: 6, borderRadius: "var(--as-radius-full)",
                  background: tone === "warn" ? "var(--as-warn)" : tone === "critical" ? "var(--as-critical)" : tone === "success" ? "var(--as-success)" : "var(--as-modal-relational)",
                  flexShrink: 0,
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span style={{ fontSize: 13, color: "var(--as-text-primary)", fontWeight: 500 }}>{title}</span>
                    <span style={{ flex: 1 }} />
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 10.5, color: "var(--as-text-tertiary)" }}>{when}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--as-text-secondary)", marginTop: 4, lineHeight: 1.45 }}>{body}</div>
                </div>
              </div>
            ))}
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
