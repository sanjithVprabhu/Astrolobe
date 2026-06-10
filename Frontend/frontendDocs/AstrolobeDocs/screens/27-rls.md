# 27 · Row-level security

> Policies table on the left (table, policy, operation, roles, predicate, created). Effective-policy tester on the right: pick a user + a query, see exactly the predicate the planner will inject.

| | |
|---|---|
| **Section** | Cluster — security |
| **Component** | `RLS` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Tenant isolation is a one-click template. The tester previews exactly the predicate the planner will add.

## Components & tokens used

`ClusterShell` · `DataTable` · `as-block-code` · `as-success` · `as-input`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function RLS() {
  return (
    <ClusterShell active="rls" crumbs={["acme-prod", "Row-level security"]}>
      <PageHeader
        eyebrow="injected at planning time · 14 policies · 4 tables"
        title="Row-level security"
        sub="Tenant isolation is a one-click template. The effective-policy tester previews exactly the predicate the planner will add."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm">Tenant isolation template</button>
          <button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> New policy</button>
        </>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 380px", minHeight: 0 }}>
        <div style={{ overflow: "auto", padding: "16px 28px" }}>
          <DataTable
            cols={["Table", "Policy", "Operation", "Roles", "Predicate", "Created"]}
            rows={[
              ["sessions",        "tenant_isolation",          "ALL",    "all except ll_admin",  "tenant_id = current_setting('app.current_tenant_id')",     "2026-09-04"],
              ["documents",       "tenant_isolation",          "SELECT", "all except ll_admin",  "tenant_id = current_setting('app.current_tenant_id')",     "2026-09-04"],
              ["documents",       "draft_writer_only",         "INSERT", "writer",               "team = current_user_team()",                                "2026-09-12"],
              ["documents",       "no_delete_finance",         "DELETE", "writer",               "team != 'Finance'",                                          "2026-10-02"],
              ["users",           "self_only",                 "SELECT", "analyst, readonly",    "id = current_user_id()",                                     "2026-09-04"],
              ["audit_log",       "team_visible",              "SELECT", "analyst",              "target_team = current_user_team() OR actor = current_user", "2026-10-22"],
            ].map(([t, p, op, r, pred, c]) => [
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5 }}>{t}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-accent)" }}>{p}</span>,
              <span className="as-chip" style={{ fontSize: 10 }}>{op}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{r}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 320, display: "block" }}>{pred}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{c}</span>,
            ])}
          />
        </div>

        <aside style={{ borderLeft: "1px solid var(--as-line)", padding: "16px 22px", display: "flex", flexDirection: "column", gap: 14, overflow: "auto", background: "var(--as-bg)" }}>
          <div className="as-eyebrow">Effective-policy tester</div>
          <div className="as-field">
            <label className="as-label">As user</label>
            <div className="as-input"><input defaultValue="analyst_ro · tenant=acme_eu" /></div>
          </div>
          <div className="as-field">
            <label className="as-label">Query</label>
            <div className="as-block-code" style={{ padding: "8px 10px", fontSize: 11.5 }}>SELECT * FROM sessions WHERE created_at &gt; now() - interval '1d'</div>
          </div>
          <button className="as-btn as-btn--secondary as-btn--sm">Run · preview predicates</button>

          <div style={{ marginTop: 6 }}>
            <div className="as-eyebrow" style={{ marginBottom: 8 }}>Planner-injected predicate</div>
            <div className="as-block-code" style={{ padding: "10px 12px", fontSize: 11.5, lineHeight: 1.55 }}>
{`WHERE (created_at > now() - interval '1d')
  AND (tenant_id = 'acme_eu')          -- tenant_isolation
  AND (
        target_team = 'Engineering'
     OR actor = 'analyst_ro'
  )                                   -- team_visible`}
            </div>
            <div style={{ marginTop: 10, padding: "10px 12px", border: "1px solid var(--as-success)", borderRadius: "var(--as-radius-sm)", background: "rgba(91,168,119,0.08)", fontSize: 12, color: "var(--as-text-primary)" }}>
              <span style={{ color: "var(--as-success)" }}><Ico n="check" sz={12} /></span> &nbsp;Query permitted with 2 row-level predicates folded into the plan. <span style={{ color: "var(--as-text-tertiary)" }}>cost +18 estimated</span>
            </div>
          </div>
        </aside>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
