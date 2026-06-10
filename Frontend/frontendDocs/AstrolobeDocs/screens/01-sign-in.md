# 01 · Sign in

> Email + password, with SSO v2 honestly disabled. The brand's first impression — the italic clause sits in the headline; the brass dot sits in the wordmark.

| | |
|---|---|
| **Section** | Pre-auth & onboarding |
| **Component** | `SignIn` |
| **Source file** | [`stage4-all-pre.jsx`](../../stage4-all-pre.jsx) |
| **Shell** | AuthShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Authenticate an existing console user. SSO is the dominant enterprise expectation but we don't ship it until v2; the screen marks it as such instead of pretending.

## Components & tokens used

`AuthShell` · `Mark` · `as-input` · `as-input--lg` · `as-btn--primary` · `as-btn--secondary` · `as-field`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function SignIn() {
  return (
    <AuthShell footer="Astrolabe · console build 1.0.0+a4f81 · changelog →">
      <div style={{ width: 380, display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Mark size={28} />
          <span style={{ fontFamily: "var(--as-font-display)", fontSize: 22, fontWeight: 500, letterSpacing: "-0.012em" }}>Astrolabe</span>
        </div>
        <div>
          <div className="as-eyebrow" style={{ marginBottom: 8 }}>Sign in</div>
          <h1 style={{ margin: 0, fontFamily: "var(--as-font-display)", fontSize: 30, fontWeight: 500, letterSpacing: "-0.018em", lineHeight: 1.15 }}>
            Welcome back.&nbsp;
            <em style={{ fontFamily: "var(--as-font-editorial)", fontStyle: "italic", fontWeight: 400, color: "var(--as-text-secondary)" }}>
              your snapshot is waiting.
            </em>
          </h1>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="as-field">
            <label className="as-label">Email</label>
            <div className="as-input">
              <input defaultValue="sasha@acme.io" />
            </div>
          </div>
          <div className="as-field">
            <label className="as-label" style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Password</span>
              <span style={{ color: "var(--as-text-tertiary)", textTransform: "none", letterSpacing: 0 }}>Forgot?</span>
            </label>
            <div className="as-input">
              <input type="password" defaultValue="••••••••••••" />
            </div>
          </div>

          <button className="as-btn as-btn--primary as-btn--lg" style={{ width: "100%", marginTop: 4 }}>
            Continue <Ico n="arrow_r" sz={14} />
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--as-text-tertiary)", fontFamily: "var(--as-font-mono)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.16em", margin: "8px 0" }}>
            <span style={{ flex: 1, height: 1, background: "var(--as-line-faint)" }} /> or <span style={{ flex: 1, height: 1, background: "var(--as-line-faint)" }} />
          </div>

          <button className="as-btn as-btn--secondary" style={{ width: "100%", opacity: 0.55, position: "relative" }} disabled>
            <Ico n="lock" sz={13} /> Continue with SSO
            <span className="as-chip" style={{ marginLeft: "auto", fontSize: 10, padding: "0 6px" }}>v2</span>
          </button>
          <div style={{ fontSize: 11, color: "var(--as-text-tertiary)", textAlign: "center" }}>
            SAML 2.0 / OIDC arrives in v2 — v1 customers use email + MFA.
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--as-line-faint)", paddingTop: 14, fontSize: 12, color: "var(--as-text-tertiary)", textAlign: "center" }}>
          No account yet? <span style={{ color: "var(--as-text-secondary)", textDecoration: "underline", textUnderlineOffset: 3 }}>Create an organization →</span>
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
