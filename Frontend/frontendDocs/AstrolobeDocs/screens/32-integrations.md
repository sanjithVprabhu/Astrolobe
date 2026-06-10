# 32 · Integrations

> Stacked grouped lists (Monitoring, Tracing, Logging, SIEM, KMS, Identity v2, Webhooks, Notifications) — each row shows the target endpoint and a status chip.

| | |
|---|---|
| **Section** | Cluster — operations |
| **Component** | `Integrations` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

One screen for the rest of your stack. We meet you where you are — log shipping, tracing, KMS, paging — not where we'd prefer.

## Components & tokens used

`ClusterShell` · `as-success` · `as-warn` · `as-text-tertiary` · `as-btn--ghost`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Integrations() {
  const groups = [
    ["Monitoring", "Prometheus · Grafana · Datadog · New Relic", [
      ["Prometheus", "https://acme-prod.astrolabe.cloud/metrics", "configured", "var(--as-success)"],
      ["Grafana dashboards", "8 JSON · Query Perf, WAL, Embedding…", "available", "var(--as-text-tertiary)"],
      ["Datadog", "metrics forwarding", "configured", "var(--as-success)"],
      ["AlertManager", "rules.yaml · 14 rules", "available", "var(--as-text-tertiary)"],
    ]],
    ["Tracing", "OpenTelemetry · Jaeger · Tempo · Honeycomb", [
      ["OTel collector", "otel.acme.io:4317", "configured · 1% sample", "var(--as-success)"],
      ["Honeycomb", "direct exporter", "—", "var(--as-text-tertiary)"],
    ]],
    ["Logging", "Vector · Fluent Bit · Filebeat", [
      ["Vector", "sink to s3://acme-logs/ll", "configured", "var(--as-success)"],
    ]],
    ["SIEM", "Splunk · Sumo · Elastic", [
      ["Splunk HEC", "https://splunk.acme.io/hec", "configured · audit", "var(--as-success)"],
    ]],
    ["KMS", "AWS · GCP · Azure · Vault · file (testing)", [
      ["AWS KMS", "alias/ll-mek · us-west-2", "configured · MEK never persisted to disk", "var(--as-success)"],
    ]],
    ["Identity · v2", "SAML 2.0 · OIDC", [
      ["Okta", "—", "v2", "var(--as-warn)"],
    ]],
    ["Webhooks", "embedding failures · alerts · backups", [
      ["embedding-failures", "https://hooks.acme.io/ll-embed", "configured", "var(--as-success)"],
      ["backup-completed", "https://hooks.acme.io/ll-backup", "configured", "var(--as-success)"],
    ]],
    ["Notifications", "Slack · PagerDuty · Opsgenie · email", [
      ["Slack #db-alerts", "incoming-webhook", "configured", "var(--as-success)"],
      ["PagerDuty", "service P0-llp", "configured", "var(--as-success)"],
    ]],
  ];

  return (
    <ClusterShell active="integrations" crumbs={["acme-prod", "Integrations"]}>
      <PageHeader
        eyebrow="external systems · spec parts XV, XVII, XVIII"
        title="Integrations"
        sub="One screen for the rest of your stack. We meet you where you are — log shipping, tracing, KMS, paging — not where we'd prefer."
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
        {groups.map(([title, sub, items]) => (
          <Card2 key={title} title={title} subtitle={sub} pad={false}>
            <div>
              {items.map(([n, ep, st, color], i) => (
                <div key={n} style={{ display: "grid", gridTemplateColumns: "200px 1fr auto auto", alignItems: "center", gap: 12, padding: "10px 16px", borderBottom: i < items.length - 1 ? "1px solid var(--as-line-faint)" : 0 }}>
                  <div>
                    <div style={{ fontSize: 13 }}>{n}</div>
                  </div>
                  <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ep}</div>
                  <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color }}>{st}</span>
                  <button className="as-btn as-btn--ghost as-btn--sm">{st === "v2" ? "Notify me" : st === "—" || st === "available" ? "Configure" : "Edit"}</button>
                </div>
              ))}
            </div>
          </Card2>
        ))}
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
