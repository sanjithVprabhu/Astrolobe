# 10 · API tokens

> Newly-created token reveal pinned to the top with the one-time hex string. Active tokens table beneath: name, scopes, creator, last used, expiry.

| | |
|---|---|
| **Section** | Organization scope |
| **Component** | `ApiTokens` |
| **Source file** | [`stage4-all-org.jsx`](../../stage4-all-org.jsx) |
| **Shell** | OrgShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Programmatic access to management — provisioning, billing, members. These tokens cannot run queries; database SQL credentials are separate, at the cluster scope.

## Components & tokens used

`OrgShell` · `DataTable` · `as-block-code` · `as-chip--accent` · `as-chip--critical`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function ApiTokens() {
  return (
    <OrgShell active="tokens" crumbs={["acme", "API tokens"]}>
      <PageHeader
        eyebrow="management API · org scope"
        title="API tokens"
        sub="Programmatic access to provisioning, billing, members. Database SQL credentials live at the cluster scope — these tokens cannot run queries."
        right={<button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> New token</button>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Newly created token reveal */}
        <Card title="Just created — copy now, you won't see this again." right={<span className="as-chip as-chip--accent">shown once</span>}>
          <div className="as-block-code" style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 10, fontSize: 12 }}>
            <span style={{ color: "var(--as-text-tertiary)" }}>ll_mgmt_</span>
            <span style={{ color: "var(--as-text-primary)" }}>v1_4Aj9KqBp8z2X_W1tCm</span>
            <span style={{ color: "var(--as-text-secondary)" }}>nQ6Lh8sR3v_Yu2dEf9Gp7HxJk0Ba</span>
            <span style={{ flex: 1 }} />
            <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="copy" sz={12} /> Copy</button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, fontSize: 12, color: "var(--as-text-secondary)" }}>
            <span style={{ width: 14, height: 14, border: "1.5px solid var(--as-line-strong)", borderRadius: 3 }} />
            I've saved this token in a safe place.
          </div>
        </Card>

        <Card title="Active tokens · 5" pad={false}>
          <DataTable
            cols={["Name", "Scopes", "Created by", "Last used", "Expires"]}
            rows={[
              ["ci-provisioner",     "clusters:write, audit:read",  "sasha", "12 min ago",  "in 312 days"],
              ["billing-export",     "billing:read",                "aria",  "6h ago",       "in 90 days"],
              ["terraform-acme",     "clusters:*, members:read",    "ravi",  "yesterday",    "in 6 months"],
              ["pagerduty-bridge",   "audit:read",                  "devon", "33 days ago",  "in 11 months"],
              ["legacy-old-runner",  "clusters:read",               "june",  "—",            "expired 4d ago"],
            ].map(([n, sc, by, used, exp]) => [
              <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-primary)" }}>{n}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{sc}</span>,
              <span style={{ fontSize: 12 }}>{by}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{used}</span>,
              <span className={`as-chip ${exp.startsWith("expired") ? "as-chip--critical" : ""}`}>{exp}</span>,
            ])}
          />
        </Card>
      </div>
    </OrgShell>
  );
}

// =========================================================================
// O7 · COMPLIANCE POSTURE
// =========================================================================
function Compliance() {
  return (
    <OrgShell active="compliance" crumbs={["acme", "Compliance posture"]}>
      <PageHeader
        eyebrow="for procurement & security review"
        title="Compliance posture"
        sub="Every framework. Every control. Mapped to the LL subsystem that implements it and the console screen that exposes it."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="download" sz={13} /> Security overview · PDF</button>
          <button className="as-btn as-btn--secondary as-btn--sm">Upload BAA</button>
        </>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          {[
            ["SOC 2",     "Type I",     "in progress · Q3 2026", "warn"],
            ["HIPAA",     "BAA available", "controls implemented",   "success"],
            ["GDPR",      "Article 17",  "right-to-erasure · residency · DPA",  "success"],
            ["PCI-DSS",   "Scoped",      "applicable controls only · not certifying", "info"],
          ].map(([n, s, body, tone]) => (
            <div key={n} style={{ padding: "14px 16px", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)" }}>
              <div className="as-eyebrow" style={{ marginBottom: 6 }}>{s}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontFamily: "var(--as-font-display)", fontSize: 18, fontWeight: 500 }}>{n}</span>
                <span className={`as-chip as-chip--${tone}`}><span className="as-chip-dot" /> {tone === "warn" ? "in progress" : tone === "info" ? "scoped" : "ready"}</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)", marginTop: 8, lineHeight: 1.5 }}>{body}</div>
            </div>
          ))}
        </div>

        <Card title="Control matrix" subtitle="control → LL feature → console screen → status" pad={false}>
          <DataTable
            cols={["Control", "Implementation", "Screen", "v1", "v2", "v3"]}
            rows={[
              ["Encryption · in transit",       "TLS 1.3 · SCRAM-SHA-256",         "Connectivity",   "✓", "—", "—"],
              ["Encryption · at rest (storage)", "AWS volume encryption · KMS",     "Connectivity",   "✓", "—", "—"],
              ["Encryption · at rest (app)",     "MEK-rooted per-file keys",        "Integrations · KMS", "—", "✓", "—"],
              ["RBAC",                          "planning-time injection",         "Roles & RBAC",   "✓", "—", "—"],
              ["Row-level security",            "policy → predicate fold",         "Row-level security", "✓", "—", "—"],
              ["Audit trail",                   "append-only · per-cluster + org", "Audit log",       "✓", "hash-chained", "—"],
              ["Right-to-erasure (GDPR)",       "FORCE REWRITE",                   "Operations",      "✓", "—", "—"],
              ["BAA (HIPAA)",                   "Enterprise contract · upload",    "this page",       "✓", "—", "—"],
              ["Data residency",                "region-pinned management plane",  "Org settings",    "✓", "per-tenant key", "multi-region"],
              ["MFA",                           "TOTP · WebAuthn",                  "Members",         "✓", "SSO MFA",     "—"],
            ].map(r => r.map((c, j) => (
              j === 3 || j === 4 || j === 5
                ? <span style={{ fontFamily: "var(--as-font-mono)", color: c === "✓" ? "var(--as-success)" : c === "—" ? "var(--as-text-tertiary)" : "var(--as-text-secondary)", fontSize: 11 }}>{c}</span>
                : <span style={{ fontSize: 12, fontFamily: j > 0 ? "var(--as-font-sans)" : "var(--as-font-mono)" }}>{c}</span>
            )))}
          />
        </Card>
      </div>
    </OrgShell>
  );
}

window.SA.screens = Object.assign(window.SA.screens || {}, {
  OrgDashboard, ClustersList, CreateClusterReview, Members, BillingUsage, ApiTokens, Compliance,
});

```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
