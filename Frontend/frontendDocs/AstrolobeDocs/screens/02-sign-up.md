# 02 · Sign up — create organization

> Two columns: a 40px display headline with the editorial italic on the left; a contained form card on the right. Org slug is shown as `acme.astrolabe.cloud` so the buyer knows what URL they'll be living at.

| | |
|---|---|
| **Section** | Pre-auth & onboarding |
| **Component** | `SignUp` |
| **Source file** | [`stage4-all-pre.jsx`](../../stage4-all-pre.jsx) |
| **Shell** | AuthShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Create a new organization plus the first member account. Region is the org metadata region, not the cluster region — the screen says so.

## Components & tokens used

`AuthShell` · `Mark` · `as-input` · `as-input-affix` · `as-card` · `as-btn--primary`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function SignUp() {
  return (
    <AuthShell>
      <div style={{ display: "grid", gridTemplateColumns: "440px 360px", gap: 56, alignItems: "center" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <Mark size={28} />
            <span style={{ fontFamily: "var(--as-font-display)", fontSize: 22, fontWeight: 500, letterSpacing: "-0.012em" }}>Astrolabe</span>
          </div>
          <h1 style={{ margin: 0, fontFamily: "var(--as-font-display)", fontSize: 40, fontWeight: 500, letterSpacing: "-0.022em", lineHeight: 1.1 }}>
            One substrate.<br/>
            <em style={{ fontFamily: "var(--as-font-editorial)", fontStyle: "italic", fontWeight: 400, color: "var(--as-text-secondary)" }}>
              one cost model, one WAL.
            </em>
          </h1>
          <p style={{ marginTop: 18, color: "var(--as-text-secondary)", fontSize: 14, lineHeight: 1.55, maxWidth: 400 }}>
            Sub-100&nbsp;ms hybrid queries across relational, vector, full-text, and graph — provisioned in two minutes, billed by what you actually use.
          </p>
          <div className="as-eyebrow" style={{ marginTop: 24, color: "var(--as-text-tertiary)" }}>2 min to first query · sample dataset included</div>
        </div>

        <div className="as-card" style={{ padding: 22, border: "1px solid var(--as-line)", background: "var(--as-surface-1)", borderRadius: "var(--as-radius-lg)" }}>
          <div className="as-eyebrow" style={{ marginBottom: 8 }}>Create organization</div>
          <h2 style={{ margin: 0, fontFamily: "var(--as-font-display)", fontSize: 18, fontWeight: 500 }}>Start your account</h2>

          <div style={{ display: "flex", flexDirection: "column", gap: 11, marginTop: 16 }}>
            <div className="as-field">
              <label className="as-label">Full name</label>
              <div className="as-input"><input placeholder="Sasha Chen" /></div>
            </div>
            <div className="as-field">
              <label className="as-label">Work email</label>
              <div className="as-input"><input placeholder="sasha@acme.io" /></div>
            </div>
            <div className="as-field">
              <label className="as-label">Org name</label>
              <div className="as-input">
                <input defaultValue="acme" />
                <span className="as-input-affix" style={{ color: "var(--as-text-tertiary)" }}>.astrolabe.cloud</span>
              </div>
            </div>
            <div className="as-field">
              <label className="as-label">Management region</label>
              <div className="as-input" style={{ justifyContent: "space-between" }}>
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 13 }}>us-west-2 (Oregon)</span>
                <Ico n="chev_d" sz={13} />
              </div>
              <div className="as-help">Stores org metadata only — cluster regions are chosen separately.</div>
            </div>
            <div className="as-field">
              <label className="as-label">Password</label>
              <div className="as-input"><input type="password" placeholder="12+ characters" /></div>
            </div>

            <button className="as-btn as-btn--primary as-btn--lg" style={{ marginTop: 6 }}>
              Create organization <Ico n="arrow_r" sz={14} />
            </button>
            <div style={{ fontSize: 11, color: "var(--as-text-tertiary)", textAlign: "center", marginTop: 2 }}>
              By continuing you agree to the <span style={{ textDecoration: "underline", textUnderlineOffset: 2 }}>terms</span>.
            </div>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
