# 35 · Schema migrations

> Editor card on top (mono draft migration with syntax-token spans, preview + apply actions). Migration history table beneath — id, applied, by, description, elapsed, rollback availability.

| | |
|---|---|
| **Section** | Database / table / object |
| **Component** | `SchemaMigrations` |
| **Source file** | [`stage4-all-l3.jsx`](../../stage4-all-l3.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

LL tracks every DDL like a migration step. Rollback is supported for reversible operations (CREATE, DROP, RENAME).

## Components & tokens used

`ClusterShell` · `as-block-code` · `as-tk-kw/str/num/com` · `DataTable` · `as-warn` · `as-success`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function SchemaMigrations() {
  return (
    <ClusterShell active="databases" crumbs={["acme-prod", "orders-prod", "Migrations"]}>
      <PageHeader
        eyebrow="auto-commit DDL · transactional DDL is v2"
        title="Schema migrations"
        sub="LL tracks every DDL like a migration step. Rollback is supported for reversible operations (CREATE, DROP, RENAME)."
        right={<button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> New migration</button>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <CardL title="Editor — draft migration: ‘rotate-tenant-policy’" subtitle="linted · dry-run preview available">
          <div className="as-block-code" style={{ padding: "12px 14px", fontSize: 12, lineHeight: 1.55 }}>
<pre style={{ margin: 0 }}>{`-- migration: rotate-tenant-policy
-- author: sasha · 2026-11-09
-- description: tighten sessions RLS to read app.current_tenant_id from JWT claim

`}<span className="as-tk-kw">DROP POLICY</span>{` IF EXISTS tenant_isolation `}<span className="as-tk-kw">ON</span>{` sessions;

`}<span className="as-tk-kw">CREATE POLICY</span>{` tenant_isolation `}<span className="as-tk-kw">ON</span>{` sessions
  `}<span className="as-tk-kw">FOR ALL</span>{`
  `}<span className="as-tk-kw">TO</span>{` PUBLIC `}<span className="as-tk-kw">EXCEPT</span>{` ll_admin
  `}<span className="as-tk-kw">USING</span>{` (tenant_id = current_setting(`}<span className="as-tk-str">'app.current_tenant_id'</span>{`));

`}<span className="as-tk-kw">CREATE INDEX</span>{` idx_sessions_tenant `}<span className="as-tk-kw">ON</span>{` sessions (tenant_id);`}</pre>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12 }}>
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>preview: 1 policy replaced · 1 index created · estimated 22s · no table rewrite</span>
            <span style={{ flex: 1 }} />
            <button className="as-btn as-btn--ghost as-btn--sm">Dry-run</button>
            <button className="as-btn as-btn--secondary as-btn--sm">Save draft</button>
            <button className="as-btn as-btn--primary as-btn--sm">Apply migration</button>
          </div>
        </CardL>

        <CardL title="History · last 30 days" pad={false}>
          <DataTable
            cols={["id", "Applied", "By", "Description", "Elapsed", "Rollback"]}
            rows={[
              ["m_2026_11_09_a", "today 13:32", "devon",  "CREATE POLICY tenant_isolation on sessions",   "0.4 s",   "available"],
              ["m_2026_11_08_b", "yesterday",   "sasha",  "ALTER COLUMN body_embed ADD MIGRATION TO …",   "—",        "(in flight)"],
              ["m_2026_11_08_a", "yesterday",   "ravi",   "CREATE INDEX idx_documents_team",              "18 s",     "available"],
              ["m_2026_11_04",   "5d ago",      "sasha",  "ALTER TABLE users ADD ROW REF org_id → org",   "1.4 s",    "available"],
              ["m_2026_10_28",   "12d ago",     "system", "CREATE TABLE audit_log_partition_2026_11",     "0.2 s",    "available"],
              ["m_2026_10_22",   "18d ago",     "ravi",   "ALTER TABLE documents ADD COLUMN tenant_id",   "4.8 s",    "not safe — drop column rewrites"],
            ].map(([id, t, by, d, el, rb]) => [
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-accent)" }}>{id}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{t}</span>,
              <span style={{ fontSize: 12 }}>{by}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 380, display: "block" }}>{d}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{el}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: rb.startsWith("available") ? "var(--as-success)" : rb.includes("not safe") ? "var(--as-warn)" : "var(--as-text-tertiary)" }}>{rb}</span>,
            ])}
          />
        </CardL>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
