# 07 · Create cluster — review step

> Three columns: step rail with 7 checked steps on the left; review groups (Identity, Region, Compute, Network, Admin, Backup) in the center; sticky cost preview rail on the right. A dashed warn panel calls out what's *not* included (replication, BYOK, BYOB — all v2).

| | |
|---|---|
| **Section** | Organization scope |
| **Component** | `CreateClusterReview` |
| **Source file** | [`stage4-all-org.jsx`](../../stage4-all-org.jsx) |
| **Shell** | OrgShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Final review before provisioning. Makes the trade-offs honest and the cost predictable. Provisioning takes 2–5 min; the API key is shown once on launch.

## Components & tokens used

`OrgShell` · `as-chip` · `as-radius-md` · `as-shadow-glow (review group)` · `as-btn--primary`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function CreateClusterReview() {
  const steps = ["Identity", "Region", "Compute & storage", "Network", "Admin", "Backup", "Review"];
  return (
    <OrgShell active="clusters" crumbs={["acme", "Clusters", "Create"]} live={false}>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "200px 1fr 340px", minHeight: 0 }}>
        {/* Step rail */}
        <aside style={{ borderRight: "1px solid var(--as-line)", padding: "22px 18px" }}>
          <div className="as-eyebrow" style={{ marginBottom: 10 }}>Create cluster</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {steps.map((s, i) => {
              const done = i < 6, active = i === 6;
              return (
                <div key={s} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 8px", fontSize: 12.5, color: active ? "var(--as-text-primary)" : "var(--as-text-tertiary)" }}>
                  <span style={{
                    width: 18, height: 18, borderRadius: "var(--as-radius-full)",
                    border: `1px solid ${active ? "var(--as-accent)" : done ? "var(--as-success)" : "var(--as-line-strong)"}`,
                    color: done ? "var(--as-success)" : active ? "var(--as-accent)" : "var(--as-text-tertiary)",
                    background: done ? "rgba(91,168,119,0.10)" : active ? "var(--as-accent-soft)" : "transparent",
                    display: "grid", placeItems: "center", fontSize: 10, fontFamily: "var(--as-font-mono)",
                  }}>{done ? <Ico n="check" sz={10} c="" /> : i + 1}</span>
                  {s}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Body */}
        <section style={{ padding: "24px 32px", overflow: "auto" }}>
          <div className="as-eyebrow">Step 7 of 7</div>
          <h1 style={{ margin: "4px 0 16px", fontFamily: "var(--as-font-display)", fontSize: 28, fontWeight: 500, letterSpacing: "-0.018em" }}>Review & launch.</h1>

          {[
            ["Identity",        ["Name", "acme-eu-prod-2"], ["Environment", "production · destructive actions gated"], ["Tags", "team:platform · region:eu"]],
            ["Region",          ["Cloud", "AWS"], ["Region", "eu-west-1 (Ireland)"], ["AZ", "euw1-az1 · single-node (v1)"]],
            ["Compute",         ["Shape", "Prod-M · 16 vCPU · 64 GB"], ["WAL disk", "100 GB local NVMe"], ["Data disk", "2 TB io2 · 16k IOPS"]],
            ["Network",         ["Exposure", "Private — PrivateLink · vpc-0a4f81"], ["IP allowlist", "—"], ["TLS", "managed · auto-rotate 90d"]],
            ["Admin",           ["LL superuser", "ops@acme.io"], ["API key", "shown once on launch · 256 bits"], ["Auth", "password + SCRAM-SHA-256 over wire"]],
            ["Backup",          ["Schedule", "daily 02:00 IST · 30d retention"], ["PITR", "7d WAL retention"], ["Destination", "managed S3-equivalent · BYOB v2"]],
          ].map(([sec, ...rows]) => (
            <div key={sec} style={{ marginBottom: 18 }}>
              <div className="as-eyebrow" style={{ marginBottom: 8, color: "var(--as-text-tertiary)" }}>{sec}</div>
              <div style={{ border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)", overflow: "hidden" }}>
                {rows.map(([k, v], i) => (
                  <div key={k} style={{ display: "grid", gridTemplateColumns: "140px 1fr auto", gap: 12, padding: "10px 16px", borderBottom: i < rows.length - 1 ? "1px solid var(--as-line-faint)" : 0, alignItems: "center" }}>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{k}</span>
                    <span style={{ fontSize: 13, color: "var(--as-text-primary)" }}>{v}</span>
                    <span style={{ fontSize: 11, color: "var(--as-text-tertiary)", cursor: "pointer" }}>edit</span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Not included */}
          <div style={{ marginTop: 22, padding: "14px 16px", border: "1px dashed var(--as-warn)", borderRadius: "var(--as-radius-md)", background: "rgba(212,160,42,0.06)" }}>
            <div className="as-eyebrow" style={{ color: "var(--as-warn)", marginBottom: 8 }}>Not included</div>
            <ul style={{ margin: 0, paddingLeft: 18, color: "var(--as-text-secondary)", fontSize: 12.5, lineHeight: 1.7 }}>
              <li>Replication & read replicas — <span style={{ color: "var(--as-text-primary)" }}>v2</span>. This cluster is single-node.</li>
              <li>Application-level encryption at rest — <span style={{ color: "var(--as-text-primary)" }}>v2</span>. Volumes are encrypted via the storage layer.</li>
              <li>BYO backup bucket — <span style={{ color: "var(--as-text-primary)" }}>v2</span>. We'll use the managed bucket meanwhile.</li>
            </ul>
          </div>
        </section>

        {/* Sticky cost rail */}
        <aside style={{ borderLeft: "1px solid var(--as-line)", padding: "24px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="as-eyebrow">Cost preview</div>
          <div>
            <div style={{ fontFamily: "var(--as-font-display)", fontSize: 36, fontWeight: 500, letterSpacing: "-0.012em" }}>$1,340</div>
            <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>per month · est. ± 5%</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--as-text-secondary)" }}>
            {[
              ["Compute", "$840"],
              ["Storage io2 · 2 TB", "$310"],
              ["WAL NVMe · 100 GB", "$22"],
              ["Backup retention", "$108"],
              ["Egress (forecast)", "$60"],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--as-line-faint)" }}>
                <span>{k}</span><span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-primary)" }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 11, color: "var(--as-text-tertiary)", lineHeight: 1.5 }}>
            Provisioning <span style={{ color: "var(--as-text-secondary)" }}>2–5 min</span>. We'll show your API key once.
          </div>
          <button className="as-btn as-btn--primary as-btn--lg" style={{ width: "100%" }}>Launch cluster <Ico n="arrow_r" sz={14} /></button>
          <button className="as-btn as-btn--ghost as-btn--sm" style={{ width: "100%" }}>Save draft</button>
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
