# 36 · Command palette (⌘K)

> Dim backdrop with a 640px palette. Top match highlighted in accent-soft with a brass left rail. Sections: Top match · Pages (4) · Recent queries (12) · Actions. Footer shows `↑↓ nav · ↵ select · ⌘. filter scope`.

| | |
|---|---|
| **Section** | Cross-cutting |
| **Component** | `CommandPalette` |
| **Source file** | [`stage4-all-l3.jsx`](../../stage4-all-l3.jsx) |
| **Shell** | ClusterShell (overlay) |
| **Artboard size** | 1280 × 800 |

## Purpose

One keyboard surface for the whole console. Navigates pages, reruns recent queries, runs scoped actions.

## Components & tokens used

`ClusterShell` · `as-shadow-lg` · `as-accent-soft` · `as-accent (left rail)` · `as-kbd`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function CommandPalette() {
  return (
    <ClusterShell active="overview" crumbs={["acme-prod", "Overview"]}>
      <div style={{ flex: 1, position: "relative", background: "var(--as-bg)" }}>
        {/* dimmed background hint */}
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)" }} />

        {/* palette */}
        <div style={{
          position: "absolute", top: 80, left: "50%", transform: "translateX(-50%)",
          width: 640, background: "var(--as-surface-1)",
          border: "1px solid var(--as-line-strong)",
          borderRadius: "var(--as-radius-lg)",
          boxShadow: "var(--as-shadow-lg)",
          overflow: "hidden",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", borderBottom: "1px solid var(--as-line)" }}>
            <Ico n="search" sz={16} c="" />
            <input defaultValue="explain last slow" style={{ flex: 1, background: "transparent", border: 0, outline: 0, color: "var(--as-text-primary)", fontFamily: "var(--as-font-sans)", fontSize: 16 }} />
            <span className="as-kbd">esc</span>
          </div>

          <div style={{ maxHeight: 420, overflow: "auto" }}>
            {[
              ["sec", "Top match"],
              ["act", "open EXPLAIN visualizer · q_8a3f12", "bolt", "↵"],
              ["act", "rerun q_8a3f12 in workbench",       "play", "⌘↵"],

              ["sec", "Pages · 4"],
              ["nav", "EXPLAIN visualizer",       "bolt", "go"],
              ["nav", "Slow queries · q_8a3f12",  "clock", "go"],
              ["nav", "Query stats",              "pulse", "go"],
              ["nav", "Operations · compactions","refresh","go"],

              ["sec", "Recent queries · 12"],
              ["q",   "WITH ranked AS (SELECT id, body <-> EMBED($1)...", "thread", "↵ run"],
              ["q",   "SELECT u.id, COUNT(*) FROM users u JOIN PATH...", "thread", "↵ run"],

              ["sec", "Actions"],
              ["act", "snapshot now",                "files",   "⌘B"],
              ["act", "vacuum documents",            "refresh", "—"],
              ["act", "explain JSON · paste plan",   "ext",     "—"],
              ["act", "search docs · 'filtered ANN'","ext",     "—"],
            ].map((r, i) => {
              if (r[0] === "sec") return (
                <div key={i} className="as-eyebrow" style={{ padding: "10px 18px 4px", color: "var(--as-text-tertiary)" }}>{r[1]}</div>
              );
              const [kind, label, ico, hint] = r;
              const isActive = i === 2;
              return (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "8px 18px",
                  background: isActive ? "var(--as-accent-soft)" : "transparent",
                  borderLeft: isActive ? "2px solid var(--as-accent)" : "2px solid transparent",
                }}>
                  <Ico n={ico} sz={14} c="" />
                  <span style={{ fontFamily: kind === "q" ? "var(--as-font-mono)" : "var(--as-font-sans)", fontSize: 13, color: "var(--as-text-primary)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
                  <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 10, color: "var(--as-text-tertiary)", letterSpacing: 0 }}>{hint}</span>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "10px 18px", borderTop: "1px solid var(--as-line)", fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>
            <span><span className="as-kbd">↑</span> <span className="as-kbd">↓</span> nav</span>
            <span><span className="as-kbd">↵</span> select</span>
            <span><span className="as-kbd">⌘</span><span className="as-kbd">.</span> filter scope</span>
            <span style={{ flex: 1 }} />
            <span>13 results</span>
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
