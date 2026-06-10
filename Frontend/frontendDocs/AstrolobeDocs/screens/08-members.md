# 08 · Members & teams

> Members table on the left, role summary + v2 Teams placeholder on the right rail. The MFA column tints red when null — a small but pointed security cue.

| | |
|---|---|
| **Section** | Organization scope |
| **Component** | `Members` |
| **Source file** | [`stage4-all-org.jsx`](../../stage4-all-org.jsx) |
| **Shell** | OrgShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Console identity. Database users (SQL access) live at the cluster scope — the page header says so.

## Components & tokens used

`OrgShell` · `DataTable` · `as-chip--accent` · `as-chip--warn`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Members() {
  const members = [
    ["MO", "Maya Okonkwo",   "maya@acme.io",   "Org owner",        "active",  "now",          "TOTP"],
    ["SC", "Sasha Chen",     "sasha@acme.io",  "Org admin",        "active",  "8 min ago",    "TOTP"],
    ["DK", "Devon Karim",    "devon@acme.io",  "Cluster operator", "active",  "1h ago",       "WebAuthn"],
    ["RP", "Ravi Patel",     "ravi@acme.io",   "Cluster operator", "active",  "5h ago",       "TOTP"],
    ["JL", "June Liu",       "june@acme.io",   "Read-only",        "active",  "2d ago",       "—"],
    ["AB", "Aria Brunner",   "aria@acme.io",   "Billing-only",     "active",  "12d ago",      "TOTP"],
    ["—",  "noah@acme.io",   "noah@acme.io",   "Cluster operator", "pending", "invited 6h ago", "—"],
  ];

  return (
    <OrgShell active="members" crumbs={["acme", "Members & teams"]}>
      <PageHeader
        eyebrow="7 members · 0 teams (v2)"
        title="Members & teams"
        sub="Console identity. Database users for SQL access live at the cluster scope."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm">Bulk roles</button>
          <button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> Invite</button>
        </>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 320px", minHeight: 0 }}>
        <div style={{ overflow: "auto", padding: "0 28px" }}>
          <div style={{ display: "flex", gap: 8, padding: "12px 0", alignItems: "center" }}>
            <div className="as-input as-input--sm" style={{ width: 220 }}>
              <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
              <input placeholder="Search members…" />
            </div>
            <span className="as-chip as-chip--accent">all · 7</span>
            <span className="as-chip">pending · 1</span>
            <span className="as-chip">no MFA · 1</span>
          </div>

          <DataTable
            dense={false}
            cols={["", "Name", "Email", "Role", "Status", "Last sign-in", "MFA", ""]}
            rows={members.map(([i, n, e, r, s, ts, mfa]) => [
              <div style={{ width: 28, height: 28, borderRadius: "var(--as-radius-full)", background: "var(--as-surface-3)", display: "grid", placeItems: "center", fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{i}</div>,
              <span style={{ color: s === "pending" ? "var(--as-text-tertiary)" : "var(--as-text-primary)" }}>{n}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{e}</span>,
              <span className="as-chip">{r}</span>,
              <span className={`as-chip ${s === "active" ? "as-chip--success" : "as-chip--warn"}`}><span className="as-chip-dot" />{s}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{ts}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: mfa === "—" ? "var(--as-warn)" : "var(--as-success)" }}>{mfa}</span>,
              <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="more" sz={14} /></button>,
            ])}
          />
        </div>

        {/* Right rail — role summary */}
        <aside style={{ borderLeft: "1px solid var(--as-line)", padding: "20px 22px", display: "flex", flexDirection: "column", gap: 16, background: "var(--as-bg)" }}>
          <div>
            <div className="as-eyebrow" style={{ marginBottom: 8 }}>Predefined roles</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {[
                ["Org owner",        "1", "everything"],
                ["Org admin",        "1", "members, clusters, billing"],
                ["Cluster operator", "3", "operate clusters they're scoped to"],
                ["Read-only",        "1", "no writes, no config"],
                ["Billing-only",     "1", "billing tab + invoices"],
              ].map(([n, c, d]) => (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-sm)", background: "var(--as-surface-1)" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12.5 }}>{n}</div>
                    <div style={{ fontSize: 10, fontFamily: "var(--as-font-mono)", color: "var(--as-text-tertiary)" }}>{d}</div>
                  </div>
                  <span className="as-count">{c}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ padding: 14, border: "1px dashed var(--as-line-strong)", borderRadius: "var(--as-radius-md)" }}>
            <div className="as-eyebrow" style={{ color: "var(--as-text-tertiary)", marginBottom: 6 }}>Teams · v2</div>
            <div style={{ fontSize: 12, color: "var(--as-text-secondary)", lineHeight: 1.55 }}>
              Group members by team for easier role assignment and cluster scoping. Shipping with the v2 identity layer.
            </div>
            <button className="as-btn as-btn--ghost as-btn--sm" style={{ marginTop: 10 }} disabled>Request early access</button>
          </div>
        </aside>
      </div>
    </OrgShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
