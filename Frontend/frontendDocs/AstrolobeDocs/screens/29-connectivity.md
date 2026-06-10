# 29 · Connectivity & endpoints

> Two endpoint cards: Native gRPC (port 7300, accent border) and Postgres wire (port 5432, relational border) — each with its connection string in a code block. IP allowlist table + PrivateLink card beneath.

| | |
|---|---|
| **Section** | Cluster — operations |
| **Component** | `Connectivity` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Two wires, two audiences. Native gRPC for SDKs; Postgres wire for everything else (psql, JDBC, ORMs).

## Components & tokens used

`ClusterShell` · `as-block-code` · `as-chip--success` · `as-accent` · `as-modal-relational` · `DataTable`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Connectivity() {
  return (
    <ClusterShell active="connectivity" crumbs={["acme-prod", "Connectivity"]}>
      <PageHeader
        eyebrow="2 endpoints · 4 IP rules · PrivateLink"
        title="Connectivity & endpoints"
        sub="Two wires, two audiences. Native gRPC for SDKs and Postgres wire for everything else (psql, JDBC, ORMs)."
        right={<button className="as-btn as-btn--secondary as-btn--sm">Test from your browser</button>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {[
            ["Native gRPC", "var(--as-accent)", "7300", "ll://acme-prod.astrolabe.cloud:7300", "Python · TS · Rust SDKs", "managed TLS · cert exp 2027-02-12"],
            ["Postgres wire", "var(--as-modal-relational)", "5432", "postgres://USER@acme-prod.astrolabe.cloud:5432/orders-prod", "psql · JDBC · SQLAlchemy · Prisma", "SCRAM-SHA-256 · TLS 1.3"],
          ].map(([title, color, port, conn, sdks, sec]) => (
            <div key={title} style={{ padding: 18, border: `1px solid ${color}`, borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <span style={{ fontFamily: "var(--as-font-display)", fontSize: 16, fontWeight: 500 }}>{title}</span>
                <span className="as-chip as-chip--success"><span className="as-chip-dot" />enabled</span>
                <span style={{ flex: 1 }} />
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>port {port}</span>
              </div>
              <div className="as-block-code" style={{ padding: "10px 12px", fontSize: 11, marginBottom: 10 }}>{conn}</div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)" }}><span style={{ color: "var(--as-text-tertiary)" }}>SDKs:</span> {sdks}</div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)" }}><span style={{ color: "var(--as-text-tertiary)" }}>Security:</span> {sec}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="copy" sz={12} /> Connection string</button>
                <button className="as-btn as-btn--ghost as-btn--sm">Disable</button>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
          <Card2 title="IP allowlist · 4 rules" subtitle="public exposure · CIDR-based" pad={false}>
            <DataTable
              cols={["CIDR", "Description", "Created by", "When", ""]}
              rows={[
                ["10.0.0.0/16",       "acme prod VPC",            "sasha", "2026-08-12", <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={12} /></button>],
                ["198.51.100.42/32",  "office NAT — sf",          "maya",  "2026-09-04", <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={12} /></button>],
                ["203.0.113.0/24",    "ci runners — circleci",    "ravi",  "2026-10-12", <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={12} /></button>],
                ["2001:db8:42::/48",  "v6 corp prefix",           "ravi",  "2026-10-12", <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={12} /></button>],
              ].map(r => r.map((c, j) => j === 0 || j === 1 ? <span style={{ fontFamily: j === 0 ? "var(--as-font-mono)" : "var(--as-font-sans)", fontSize: 11.5 }}>{c}</span> : <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{c}</span>))}
            />
          </Card2>

          <Card2 title="PrivateLink · VPC peering">
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5 }}>
              {[
                ["Endpoint service",  "com.amazonaws.vpce.us-west-2.vpce-svc-04a8f"],
                ["State",             "available"],
                ["Acceptances",       "2 · vpc-0a4f81 (acme-prod) · vpc-082c11 (acme-shared)"],
                ["DNS",               "acme-prod.astrolabe.cloud → vpce-04a8.us-west-2"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: 8, padding: "5px 0", borderBottom: "1px solid var(--as-line-faint)" }}>
                  <span className="as-eyebrow">{k}</span>
                  <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-secondary)" }}>{v}</span>
                </div>
              ))}
            </div>
            <button className="as-btn as-btn--secondary as-btn--sm" style={{ marginTop: 12 }}>Manage peerings →</button>
          </Card2>
        </div>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
