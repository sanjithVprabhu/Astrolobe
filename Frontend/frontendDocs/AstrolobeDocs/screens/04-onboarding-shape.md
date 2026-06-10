# 04 · Onboarding wizard — instance shape (step 4 of 6)

> Top progress strip with 6 step pills. Shape grid on the left (six predefined + Custom) — each card has the brass radio, the dollar figure, and the workload fit. Sticky summary panel on the right.

| | |
|---|---|
| **Section** | Pre-auth & onboarding |
| **Component** | `OnboardingShape` |
| **Source file** | [`stage4-all-pre.jsx`](../../stage4-all-pre.jsx) |
| **Shell** | Frame + GridBg |
| **Artboard size** | 1280 × 800 |

## Purpose

Sizing is a high-stakes decision for first-time buyers. The shapes follow the architectural spec's sizing guidance, and each one names the workload it comfortably supports.

## Components & tokens used

`Frame` · `GridBg` · `Mark` · `as-eyebrow` · `as-radius-md` · `as-accent-soft` · `as-shadow-glow` · `as-btn--primary`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function OnboardingShape() {
  const shapes = [
    ["Dev-XS",  "2 vCPU · 4 GB · 100 GB NVMe",    "$28/mo",  "evaluation, sample datasets",            false],
    ["Dev-S",   "4 vCPU · 8 GB · 250 GB NVMe",    "$92/mo",  "small dev, single-team prototyping",      false],
    ["Prod-S",  "8 vCPU · 32 GB · 1 TB NVMe",     "$680/mo", "up to 50 GB data · 200 QPS hybrid",       true],
    ["Prod-M",  "16 vCPU · 64 GB · 2 TB NVMe",    "$1,340/mo","up to 200 GB data · 800 QPS hybrid",     false],
    ["Prod-L",  "32 vCPU · 128 GB · 4 TB NVMe",   "$2,640/mo","up to 1 TB data · 2k QPS hybrid",        false],
    ["Custom",  "tune CPU / RAM / NVMe / WAL",    "—",       "WAL on local NVMe, data on netvol",       false],
  ];

  return (
    <Frame>
      <div style={{ position: "relative", height: "100%", display: "flex", flexDirection: "column" }}>
        <GridBg opacity={0.7} />

        {/* Header */}
        <header style={{
          position: "relative", zIndex: 1, padding: "20px 32px",
          display: "flex", alignItems: "center", gap: 14,
          borderBottom: "1px solid var(--as-line)",
        }}>
          <Mark size={22} />
          <span style={{ fontFamily: "var(--as-font-display)", fontSize: 16, fontWeight: 500 }}>Astrolabe</span>
          <span style={{ width: 1, height: 18, background: "var(--as-line)" }} />
          <div className="as-eyebrow">First cluster · step 4 of 6</div>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 6 }}>
            {[1,2,3,4,5,6].map((n) => (
              <div key={n} style={{
                width: 28, height: 4, borderRadius: 2,
                background: n <= 4 ? "var(--as-accent)" : "var(--as-line)",
              }} />
            ))}
          </div>
          <span className="as-eyebrow" style={{ marginLeft: 12, color: "var(--as-text-tertiary)" }}>~ 2 min remaining</span>
        </header>

        {/* Body */}
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 340px", minHeight: 0, position: "relative", zIndex: 1 }}>
          {/* Left — shape selector */}
          <div style={{ padding: "28px 36px", overflow: "auto" }}>
            <div className="as-eyebrow">Step 4</div>
            <h1 style={{ margin: "6px 0 6px", fontFamily: "var(--as-font-display)", fontSize: 30, fontWeight: 500, letterSpacing: "-0.018em" }}>
              Pick an instance shape.&nbsp;
              <em style={{ fontFamily: "var(--as-font-editorial)", fontStyle: "italic", fontWeight: 400, color: "var(--as-text-secondary)" }}>
                you can resize later — your data stays put.
              </em>
            </h1>
            <p style={{ margin: "0 0 18px", color: "var(--as-text-secondary)", fontSize: 13, maxWidth: 620, lineHeight: 1.55 }}>
              Shapes map to the sizing guidance in the architectural spec. Each one names the workload it comfortably supports — pick the one closest to yours.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {shapes.map(([name, hw, price, fit, picked]) => (
                <div key={name} style={{
                  padding: "14px 16px", border: `1px solid ${picked ? "var(--as-accent)" : "var(--as-line)"}`,
                  borderRadius: "var(--as-radius-md)",
                  background: picked ? "var(--as-accent-soft)" : "var(--as-surface-1)",
                  boxShadow: picked ? "var(--as-shadow-glow)" : "none",
                  position: "relative",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{
                      width: 14, height: 14, borderRadius: "var(--as-radius-full)",
                      border: `1.5px solid ${picked ? "var(--as-accent)" : "var(--as-line-strong)"}`,
                      background: picked ? "radial-gradient(circle, var(--as-accent) 40%, transparent 42%)" : "transparent",
                    }} />
                    <span style={{ fontFamily: "var(--as-font-display)", fontSize: 15, fontWeight: 500 }}>{name}</span>
                    <span style={{ flex: 1 }} />
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-secondary)" }}>{price}</span>
                  </div>
                  <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", marginTop: 6, letterSpacing: 0 }}>{hw}</div>
                  <div style={{ fontSize: 12, color: "var(--as-text-secondary)", marginTop: 4 }}>{fit}</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 22, padding: "12px 14px", border: "1px solid var(--as-line-faint)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-2)" }}>
              <div className="as-eyebrow" style={{ marginBottom: 6 }}>Recommendation</div>
              <div style={{ fontSize: 12.5, color: "var(--as-text-primary)", lineHeight: 1.55 }}>
                Prod-S comfortably handles <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-secondary)" }}>~50 GB of indexed data</span> at <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-secondary)" }}>200 QPS</span> hybrid (vec + text + relational join). For higher recall on filtered ANN, choose Prod-M.
              </div>
            </div>
          </div>

          {/* Right — summary panel */}
          <aside style={{ borderLeft: "1px solid var(--as-line)", padding: "24px 24px", display: "flex", flexDirection: "column", gap: 14, background: "var(--as-bg)" }}>
            <div className="as-eyebrow">Summary</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              {[
                ["Name", "acme-prod"],
                ["Environment", "production"],
                ["Cloud", "AWS · us-west-2 · usw2-az1"],
                ["Shape", "Prod-S — 8 vCPU · 32 GB"],
                ["Storage tier", "io2 · 1 TB"],
                ["Endpoints", "Native gRPC + Postgres wire"],
                ["Backup", "daily 03:00 PT · 30d retention"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 10, color: "var(--as-text-tertiary)", letterSpacing: "0.08em", textTransform: "uppercase", flex: "0 0 88px" }}>{k}</span>
                  <span style={{ fontSize: 12.5, color: "var(--as-text-primary)", flex: 1 }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ borderTop: "1px solid var(--as-line-faint)", marginTop: 6, paddingTop: 14, display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 10, color: "var(--as-text-tertiary)", letterSpacing: "0.08em", textTransform: "uppercase", flex: "0 0 88px" }}>Monthly</span>
              <span style={{ fontFamily: "var(--as-font-display)", fontSize: 22, fontWeight: 500 }}>$680<span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", marginLeft: 4 }}>est.</span></span>
            </div>
            <div style={{ fontSize: 11, color: "var(--as-text-tertiary)", lineHeight: 1.5 }}>
              Provisioning typically completes in <span style={{ color: "var(--as-text-secondary)" }}>2–5 minutes</span>. You'll land on the overview with a guided first-query tour.
            </div>
            <div style={{ flex: 1 }} />
            <div style={{ display: "flex", gap: 8 }}>
              <button className="as-btn as-btn--ghost as-btn--sm" style={{ flex: 1 }}>
                <Ico n="arrow_l" sz={12} /> Back
              </button>
              <button className="as-btn as-btn--primary as-btn--sm" style={{ flex: 2 }}>
                Continue <Ico n="arrow_r" sz={12} />
              </button>
            </div>
          </aside>
        </div>
      </div>
    </Frame>
  );
}

window.SA.screens = Object.assign(window.SA.screens || {}, {
  SignIn, SignUp, Invitation, OnboardingShape,
});

```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
