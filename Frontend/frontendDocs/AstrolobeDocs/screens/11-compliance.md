# 11 · Compliance posture

> Four framework cards (SOC 2, HIPAA, GDPR, PCI-DSS) with status tones; below, a control matrix mapping every control to its LL feature, its console screen, and which version (v1/v2/v3) it ships in.

| | |
|---|---|
| **Section** | Organization scope |
| **Component** | `Compliance` |
| **Source file** | [`stage4-all-org.jsx`](../../stage4-all-org.jsx) |
| **Shell** | OrgShell |
| **Artboard size** | 1280 × 800 |

## Purpose

For procurement and security review. The matrix is the single most compressed audit you can hand a CISO.

## Components & tokens used

`OrgShell` · `DataTable` · `as-chip--success` · `as-chip--warn` · `as-chip--info`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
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
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
