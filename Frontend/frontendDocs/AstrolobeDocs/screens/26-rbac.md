# 26 · Roles & RBAC — privilege matrix

> Role rail on the left (8 roles). Privilege matrix on the right — rows are objects (tables, columns, system tables), columns are roles, cells are SIUDR letters tinted by operation (S=graph hue, I=relational, U=text, D=critical, R=accent).

| | |
|---|---|
| **Section** | Cluster — security |
| **Component** | `RBAC` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

LL's RBAC is injected into the plan before execution. This matrix is the most concentrated way to audit who can do what.

## Components & tokens used

`ClusterShell` · `as-chip` · `as-chip--accent (count)` · `as-modal-graph/relational/text` · `as-critical` · `as-accent`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function RBAC() {
  return (
    <ClusterShell active="rbac" crumbs={["acme-prod", "Roles & RBAC", "Privilege matrix"]}>
      <PageHeader
        eyebrow="enforced at planning time · 8 roles · 4 inheritance edges"
        title="Roles & RBAC"
        sub="LL's RBAC is injected into the plan before execution. The privilege matrix is the most concentrated way to audit who can do what."
        right={<button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> New role</button>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "240px 1fr", minHeight: 0 }}>
        <aside style={{ borderRight: "1px solid var(--as-line)", padding: "14px 12px", overflow: "auto" }}>
          <div className="as-eyebrow" style={{ padding: "0 8px 8px" }}>Roles</div>
          {[
            ["ll_admin", "system", true, 2],
            ["ll_system", "system", false, 1],
            ["owner",     "user",   false, 1],
            ["writer",    "user",   false, 4],
            ["analyst",   "user",   false, 12],
            ["analyst_finance", "user", false, 2],
            ["analyst_eng",     "user", false, 4],
            ["readonly",        "user", false, 6],
          ].map(([n, t, active, members]) => (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: "var(--as-radius-sm)", background: active ? "var(--as-surface-2)" : "transparent", color: active ? "var(--as-text-primary)" : "var(--as-text-secondary)", fontSize: 12.5 }}>
              <Ico n="shield" sz={12} />
              <span style={{ fontFamily: "var(--as-font-mono)", flex: 1 }}>{n}</span>
              <span style={{ fontSize: 10, color: "var(--as-text-tertiary)", fontFamily: "var(--as-font-mono)" }}>{t}</span>
              <span className="as-count">{members}</span>
            </div>
          ))}
        </aside>

        <div style={{ overflow: "auto", padding: "16px 28px" }}>
          <div className="as-eyebrow">Privilege matrix · role × object</div>
          <h2 style={{ margin: "4px 0 14px", fontFamily: "var(--as-font-display)", fontSize: 18, fontWeight: 500 }}>Database orders-prod</h2>

          <div style={{ overflow: "auto", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--as-font-mono)", fontSize: 11.5 }}>
              <thead>
                <tr>
                  <th style={{ padding: "10px 14px", textAlign: "left", borderBottom: "1px solid var(--as-line)", background: "var(--as-bg)", position: "sticky", top: 0, color: "var(--as-text-tertiary)", fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: "normal" }}>Object</th>
                  {["ll_admin", "writer", "analyst", "analyst_finance", "readonly"].map(r => (
                    <th key={r} style={{ padding: "10px 8px", textAlign: "center", borderBottom: "1px solid var(--as-line)", background: "var(--as-bg)", position: "sticky", top: 0, color: "var(--as-text-secondary)", fontSize: 10, fontWeight: "normal" }}>{r}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["documents",            "SIUDR", "SIU__", "S____", "S____",  "S____"],
                  ["documents.body_*",     "SIUDR", "SIU__", "_____", "S____",  "_____"],
                  ["users",                "SIUDR", "S____", "S____", "S____",  "S____"],
                  ["users.email · masked", "SIUDR", "_____", "_____", "S____",  "_____"],
                  ["sessions",             "SIUDR", "SIUDR", "S____", "S____",  "S____"],
                  ["audit_log",            "SIUDR", "____R", "____R", "____R",  "____R"],
                  ["_system.compactions",  "SIUDR", "S____", "S____", "S____",  "S____"],
                  ["_system.embedding_jobs", "SIUDR", "_____", "_____", "_____", "_____"],
                ].map(([obj, ...cells], i) => (
                  <tr key={obj} style={{ borderBottom: "1px solid var(--as-line-faint)" }}>
                    <td style={{ padding: "8px 14px", color: "var(--as-text-primary)" }}>{obj}</td>
                    {cells.map((c, j) => (
                      <td key={j} style={{ padding: "8px 8px", textAlign: "center", color: c.includes("_") && !c.match(/[SIUDR]/) ? "var(--as-text-tertiary)" : "var(--as-text-secondary)", letterSpacing: 1 }}>
                        {c.split("").map((ch, k) => (
                          <span key={k} style={{ color: ch === "_" ? "rgba(168,171,178,0.15)" : ["S", "I", "U", "D", "R"][k] === "S" ? "var(--as-modal-graph)" : ["S", "I", "U", "D", "R"][k] === "I" ? "var(--as-modal-relational)" : ["S", "I", "U", "D", "R"][k] === "U" ? "var(--as-modal-text)" : ["S", "I", "U", "D", "R"][k] === "D" ? "var(--as-critical)" : "var(--as-accent)" }}>{ch}</span>
                        ))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 10, fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", letterSpacing: 0 }}>
            <span style={{ color: "var(--as-modal-graph)" }}>S</span> elect · <span style={{ color: "var(--as-modal-relational)" }}>I</span> nsert · <span style={{ color: "var(--as-modal-text)" }}>U</span> pdate · <span style={{ color: "var(--as-critical)" }}>D</span> elete · <span style={{ color: "var(--as-accent)" }}>R</span> eferences · "_" = denied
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
