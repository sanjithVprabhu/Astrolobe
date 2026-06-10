# 25 · Cluster users (database principals)

> Distinct from console org members — these are SCRAM/API-key principals that connect over wire. Table + a detail card showing API keys (one active, one revoked) and the wire-protocol fine print.

| | |
|---|---|
| **Section** | Cluster — security |
| **Component** | `ClusterUsers` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Principals that connect over gRPC or Postgres wire. Credentials never traverse in plaintext.

## Components & tokens used

`ClusterShell` · `DataTable` · `as-chip--success` · `as-chip--critical`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function ClusterUsers() {
  return (
    <ClusterShell active="users" crumbs={["acme-prod", "Users"]}>
      <PageHeader
        eyebrow="LL database users · distinct from console org members"
        title="Users"
        sub="Principals that connect over gRPC or Postgres wire. SCRAM-SHA-256 over wire — credentials never traverse in plaintext."
        right={<button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> Create user</button>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
        <DataTable
          dense={false}
          cols={["User", "Auth", "Roles", "Sessions", "Last sign-in", "Failed (24h)", "Created"]}
          rows={[
            ["sasha",          "password + api_key",  "ll_admin, owner",                  "2", "8m ago",   "0",  "2026-08-12"],
            ["ravi",           "password",            "ll_admin",                          "0", "5h ago",   "0",  "2026-08-15"],
            ["analyst_ro",     "password",            "analyst (SELECT only)",            "12","now",      "2",  "2026-08-22"],
            ["backend_writer", "api_key",             "writer · scoped to documents",     "4", "now",      "0",  "2026-09-04"],
            ["embed_worker",   "api_key",             "internal · ll_system",             "8", "now",      "0",  "2026-09-04"],
            ["external_dash",  "password",            "analyst (SELECT only)",            "0", "12d ago",  "8",  "2026-09-18"],
            ["legacy_v0",      "password",            "—",                                 "0", "—",        "—",  "2026-04-12"],
          ].map(([u, a, r, s, ls, fail, c]) => [
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12 }}>{u}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{a}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{r}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: s === "0" ? "var(--as-text-tertiary)" : "var(--as-text-primary)" }}>{s}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{ls}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: parseInt(fail) > 5 ? "var(--as-warn)" : parseInt(fail) === 0 ? "var(--as-text-tertiary)" : "var(--as-text-secondary)" }}>{fail}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{c}</span>,
          ])}
        />

        <Card2 title="Detail · backend_writer" subtitle="API key · scoped role">
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 20 }}>
            <div>
              <div className="as-eyebrow" style={{ marginBottom: 10 }}>API keys · 2</div>
              <div style={{ border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-sm)", overflow: "hidden" }}>
                {[
                  ["prod-2026-09",  "active",     "ll_writer_v1_4Aj9KqBp8z2X…", "32 days ago"],
                  ["prod-2026-04",  "revoked",    "ll_writer_v1_8Hx7TqPnRkV…", "6 months ago"],
                ].map(([n, st, k, c], i) => (
                  <div key={n} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 12, padding: "10px 14px", borderBottom: i === 0 ? "1px solid var(--as-line-faint)" : 0 }}>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12 }}>{n}</span>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{k}</span>
                    <span className={`as-chip ${st === "active" ? "as-chip--success" : "as-chip--critical"}`}>{st}</span>
                  </div>
                ))}
              </div>
              <button className="as-btn as-btn--secondary as-btn--sm" style={{ marginTop: 10 }}><Ico n="plus" sz={12} /> Create API key</button>
            </div>

            <div>
              <div className="as-eyebrow" style={{ marginBottom: 10 }}>Recent failed auth · security signal</div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)" }}>None in the last 24h. Brute-force backoff kicks in at 5 failures within 1 minute from the same source IP.</div>
              <div className="as-eyebrow" style={{ marginTop: 16, marginBottom: 8 }}>Wire protocol</div>
              <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-text-secondary)", lineHeight: 1.6 }}>
                Connects over <span style={{ color: "var(--as-text-primary)" }}>native gRPC</span> with API key.<br/>
                Postgres wire would negotiate <span style={{ color: "var(--as-text-primary)" }}>SCRAM-SHA-256</span>.<br/>
                <span style={{ color: "var(--as-warn)" }}>OAuth/OIDC · mTLS — v2.</span>
              </div>
            </div>
          </div>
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
