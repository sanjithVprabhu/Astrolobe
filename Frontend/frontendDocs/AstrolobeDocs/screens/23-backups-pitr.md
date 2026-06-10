# 23 · Backups & PITR

> RPO + RTO objectives on the left (display 30px). 7-day WAL PITR slider on the right with daily backup tick-marks and a brass scrubber. Backup history table beneath.

| | |
|---|---|
| **Section** | Cluster — recovery |
| **Component** | `Backups` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Physical backup with hot and cold modes. PITR window equals the WAL retention you've configured.

## Components & tokens used

`ClusterShell` · `as-eyebrow` · `as-accent` · `DataTable` · `as-chip--success`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Backups() {
  return (
    <ClusterShell active="backups" crumbs={["acme-prod", "Backups & PITR"]}>
      <PageHeader
        eyebrow="daily 02:00 PT · 30d retention · 7d WAL · managed bucket"
        title="Backups & PITR"
        sub="Physical backup with hot and cold modes. PITR window is the WAL retention you've configured."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="settings" sz={13} /> Schedule</button>
          <button className="as-btn as-btn--primary as-btn--sm">Snapshot now</button>
        </>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* RPO / RTO + PITR slider */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 16 }}>
          <Card2 title="Recovery objectives" subtitle="given current config">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div className="as-eyebrow">RPO · max data loss</div>
                <div style={{ fontFamily: "var(--as-font-display)", fontSize: 30, fontWeight: 500, letterSpacing: "-0.012em" }}>up to 24h<span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-tertiary)" }}> absent a checkpoint</span></div>
                <div style={{ fontSize: 11.5, color: "var(--as-text-secondary)", marginTop: 2 }}>Tighten by increasing backup frequency or enabling WAL streaming (v2).</div>
              </div>
              <div>
                <div className="as-eyebrow">RTO · target restore time</div>
                <div style={{ fontFamily: "var(--as-font-display)", fontSize: 30, fontWeight: 500, letterSpacing: "-0.012em" }}>~ 18 min<span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-tertiary)" }}> for 218 MB / 1.4 GB</span></div>
                <div style={{ fontSize: 11.5, color: "var(--as-text-secondary)", marginTop: 2 }}>Restore as new cluster (default). In-place is faster but destructive.</div>
              </div>
            </div>
          </Card2>

          <Card2 title="PITR · 7-day WAL window" subtitle="pick a target LSN or wall-clock">
            <div style={{ padding: "10px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", marginBottom: 8 }}>
                <span>2026-11-02 02:00</span>
                <span>now · 2026-11-09 14:22</span>
              </div>
              <div style={{ position: "relative", height: 28, background: "var(--as-line-faint)", borderRadius: 4 }}>
                {/* daily backups */}
                {[10, 24, 38, 52, 66, 80, 94].map((pct, i) => (
                  <div key={i} style={{ position: "absolute", left: `${pct}%`, top: -3, width: 2, height: 34, background: "var(--as-text-tertiary)" }} />
                ))}
                {/* WAL bar */}
                <div style={{ position: "absolute", left: 0, right: 0, top: 10, height: 8, background: "var(--as-accent-soft)", borderRadius: 2 }} />
                {/* picker */}
                <div style={{ position: "absolute", left: "62%", top: -4, width: 10, height: 36, border: "2px solid var(--as-accent)", background: "var(--as-bg)" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
                <div>
                  <div className="as-eyebrow">selected target</div>
                  <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 13, color: "var(--as-text-primary)" }}>2026-11-07 18:42:11 PT · LSN 0x7F4B91A2</div>
                </div>
                <button className="as-btn as-btn--secondary as-btn--sm">Restore to point …</button>
              </div>
            </div>
          </Card2>
        </div>

        <Card2 title="Backups · last 30 days" pad={false}>
          <DataTable
            cols={["When", "Type", "Size", "Target", "Status", "Retention", "Verified"]}
            rows={[
              ["02:00 PT (today)", "hot · incremental", "184 MB", "managed s3 · pdx-1", "ok",      "30d", "✓ 14:08 today"],
              ["02:00 PT (-1d)",   "hot · incremental", "192 MB", "managed s3 · pdx-1", "ok",      "30d", "✓ yesterday"],
              ["02:00 PT (-2d)",   "hot · full",        "1.42 GB","managed s3 · pdx-1", "ok",      "30d", "✓ 2d ago"],
              ["02:00 PT (-7d)",   "hot · incremental", "168 MB", "managed s3 · pdx-1", "ok",      "30d", "✓ 7d ago"],
              ["02:00 PT (-14d)",  "cold · full",       "1.38 GB","managed s3 · pdx-1", "ok",      "180d","✓ 14d ago"],
              ["02:00 PT (-30d)",  "cold · full",       "1.21 GB","managed s3 · pdx-1", "ok",      "180d","not yet"],
            ].map(([w, t, s, tg, st, ret, v]) => [
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5 }}>{w}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: t.includes("full") ? "var(--as-modal-vector)" : "var(--as-text-secondary)" }}>{t}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{s}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{tg}</span>,
              <span className="as-chip as-chip--success"><span className="as-chip-dot" />{st}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{ret}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: v.startsWith("✓") ? "var(--as-success)" : "var(--as-text-tertiary)" }}>{v}</span>,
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
