/**
 * W8.10 · Integrations
 *
 * Stacked grouped lists (Monitoring, Tracing, Logging, SIEM, KMS,
 * Identity · v2, Webhooks, Notifications) — each row shows the
 * target endpoint and a status chip, with a Configure / Edit /
 * Notify me action button.
 *
 * Active sidebar id: "integrations".
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader } from "@/components/atoms";

type StatusKind = "configured" | "available" | "v2" | "pending";

interface IntegrationRow {
  readonly name: string;
  readonly endpoint: string;
  readonly status: string;
  readonly statusKind: StatusKind;
  readonly statusColor: string;
}

interface IntegrationGroup {
  readonly title: string;
  readonly subtitle: string;
  readonly items: ReadonlyArray<IntegrationRow>;
}

const GROUPS: ReadonlyArray<IntegrationGroup> = [
  {
    title: "Monitoring",
    subtitle: "Prometheus · Grafana · Datadog · New Relic",
    items: [
      { name: "Prometheus",          endpoint: "https://acme-prod.astrolabe.cloud/metrics", status: "configured",         statusKind: "configured", statusColor: "var(--as-success)" },
      { name: "Grafana dashboards",  endpoint: "8 JSON · Query Perf, WAL, Embedding…",        status: "available",          statusKind: "available",  statusColor: "var(--as-text-tertiary)" },
      { name: "Datadog",             endpoint: "metrics forwarding",                          status: "configured",         statusKind: "configured", statusColor: "var(--as-success)" },
      { name: "AlertManager",        endpoint: "rules.yaml · 14 rules",                       status: "available",          statusKind: "available",  statusColor: "var(--as-text-tertiary)" },
    ],
  },
  {
    title: "Tracing",
    subtitle: "OpenTelemetry · Jaeger · Tempo · Honeycomb",
    items: [
      { name: "OTel collector", endpoint: "otel.acme.io:4317",     status: "configured · 1% sample", statusKind: "configured", statusColor: "var(--as-success)" },
      { name: "Honeycomb",      endpoint: "direct exporter",       status: "—",                      statusKind: "available",  statusColor: "var(--as-text-tertiary)" },
    ],
  },
  {
    title: "Logging",
    subtitle: "Vector · Fluent Bit · Filebeat",
    items: [
      { name: "Vector", endpoint: "sink to s3://acme-logs/ll", status: "configured", statusKind: "configured", statusColor: "var(--as-success)" },
    ],
  },
  {
    title: "SIEM",
    subtitle: "Splunk · Sumo · Elastic",
    items: [
      { name: "Splunk HEC", endpoint: "https://splunk.acme.io/hec", status: "configured · audit", statusKind: "configured", statusColor: "var(--as-success)" },
    ],
  },
  {
    title: "KMS",
    subtitle: "AWS · GCP · Azure · Vault · file (testing)",
    items: [
      { name: "AWS KMS", endpoint: "alias/ll-mek · us-west-2", status: "configured · MEK never persisted to disk", statusKind: "configured", statusColor: "var(--as-success)" },
    ],
  },
  {
    title: "Identity · v2",
    subtitle: "SAML 2.0 · OIDC",
    items: [
      { name: "Okta", endpoint: "—", status: "v2", statusKind: "v2", statusColor: "var(--as-warn)" },
    ],
  },
  {
    title: "Webhooks",
    subtitle: "embedding failures · alerts · backups",
    items: [
      { name: "embedding-failures", endpoint: "https://hooks.acme.io/ll-embed",  status: "configured", statusKind: "configured", statusColor: "var(--as-success)" },
      { name: "backup-completed",   endpoint: "https://hooks.acme.io/ll-backup", status: "configured", statusKind: "configured", statusColor: "var(--as-success)" },
    ],
  },
  {
    title: "Notifications",
    subtitle: "Slack · PagerDuty · Opsgenie · email",
    items: [
      { name: "Slack #db-alerts", endpoint: "incoming-webhook", status: "configured", statusKind: "configured", statusColor: "var(--as-success)" },
      { name: "PagerDuty",        endpoint: "service P0-llp",   status: "configured", statusKind: "configured", statusColor: "var(--as-success)" },
    ],
  },
];

function actionLabelFor(kind: StatusKind): string {
  if (kind === "v2") return "Notify me";
  if (kind === "available" || kind === "pending") return "Configure";
  return "Edit";
}

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

export default async function IntegrationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;

  return (
    <ClusterShell active="integrations" crumbs={["acme-prod", "Integrations"]}>
      <PageHeader
        eyebrow="external systems · spec parts XV, XVII, XVIII"
        title="Integrations"
        sub="One screen for the rest of your stack. We meet you where you are — log shipping, tracing, KMS, paging — not where we'd prefer."
      />

      <div
        style={{
          flex: 1,
          padding: "16px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-4)",
        }}
      >
        {GROUPS.map((g) => (
          <section key={g.title} className="as-card" style={{ overflow: "hidden" }}>
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">{g.title}</h3>
                <div className="as-card-subtitle">{g.subtitle}</div>
              </div>
            </header>
            <div>
              {g.items.map((it, i) => (
                <div
                  key={it.name}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "200px 1fr auto auto",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 16px",
                    borderBottom:
                      i < g.items.length - 1 ? "1px solid var(--as-line-faint)" : 0,
                  }}
                >
                  <div style={{ fontSize: 13, color: "var(--as-text-primary)" }}>
                    {it.name}
                  </div>
                  <div
                    style={{
                      ...monoSm,
                      color: "var(--as-text-tertiary)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {it.endpoint}
                  </div>
                  <span
                    style={{
                      ...monoSm,
                      color: it.statusColor,
                    }}
                  >
                    {it.status}
                  </span>
                  <button
                    type="button"
                    className="as-btn as-btn--ghost as-btn--sm"
                  >
                    {actionLabelFor(it.statusKind)}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </ClusterShell>
  );
}
