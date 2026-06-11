/**
 * W8.7 · Connectivity & endpoints
 *
 * Two endpoint cards on top — Native gRPC (port 7300, accent border)
 * and Postgres wire (port 5432, relational border) — each with its
 * connection string in a code block. Below: an IP allowlist table
 * on the left and a PrivateLink / VPC peering summary on the right.
 *
 * Active sidebar id: "connectivity".
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, DataTable, Ico } from "@/components/atoms";

interface Endpoint {
  readonly title: string;
  readonly borderColor: string;
  readonly port: string;
  readonly connString: string;
  readonly sdks: string;
  readonly security: string;
}

const ENDPOINTS: ReadonlyArray<Endpoint> = [
  {
    title: "Native gRPC",
    borderColor: "var(--as-accent)",
    port: "7300",
    connString: "ll://acme-prod.astrolabe.cloud:7300",
    sdks: "Python · TS · Rust SDKs",
    security: "managed TLS · cert exp 2027-02-12",
  },
  {
    title: "Postgres wire",
    borderColor: "var(--as-modal-relational)",
    port: "5432",
    connString:
      "postgres://USER@acme-prod.astrolabe.cloud:5432/orders-prod",
    sdks: "psql · JDBC · SQLAlchemy · Prisma",
    security: "SCRAM-SHA-256 · TLS 1.3",
  },
];

interface AllowlistRow {
  readonly cidr: string;
  readonly description: string;
  readonly createdBy: string;
  readonly when: string;
}

const ALLOWLIST: ReadonlyArray<AllowlistRow> = [
  { cidr: "10.0.0.0/16",       description: "acme prod VPC",   createdBy: "sasha", when: "2026-08-12" },
  { cidr: "198.51.100.42/32",  description: "office NAT — sf", createdBy: "maya",  when: "2026-09-04" },
  { cidr: "203.0.113.0/24",    description: "ci runners — circleci", createdBy: "ravi", when: "2026-10-12" },
  { cidr: "2001:db8:42::/48",  description: "v6 corp prefix",  createdBy: "ravi",  when: "2026-10-12" },
];

const PRIVATELINK: ReadonlyArray<readonly [string, string]> = [
  ["Endpoint service", "com.amazonaws.vpce.us-west-2.vpce-svc-04a8f"],
  ["State",            "available"],
  ["Acceptances",      "2 · vpc-0a4f81 (acme-prod) · vpc-082c11 (acme-shared)"],
  ["DNS",              "acme-prod.astrolabe.cloud → vpce-04a8.us-west-2"],
];

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

export default async function ConnectivityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;

  return (
    <ClusterShell active="connectivity" crumbs={["acme-prod", "Connectivity"]}>
      <PageHeader
        eyebrow="2 endpoints · 4 IP rules · PrivateLink"
        title="Connectivity & endpoints"
        sub="Two wires, two audiences. Native gRPC for SDKs and Postgres wire for everything else (psql, JDBC, ORMs)."
        right={
          <button type="button" className="as-btn as-btn--secondary as-btn--sm">
            Test from your browser
          </button>
        }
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
        {/* Endpoint cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "var(--as-space-4)",
          }}
        >
          {ENDPOINTS.map((ep) => (
            <div
              key={ep.title}
              style={{
                padding: 18,
                border: `1px solid ${ep.borderColor}`,
                borderRadius: "var(--as-radius-md)",
                background: "var(--as-surface-1)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: 16,
                    fontWeight: "var(--as-weight-medium)",
                    color: "var(--as-text-primary)",
                  }}
                >
                  {ep.title}
                </span>
                <span className="as-chip as-chip--success">
                  <span className="as-chip-dot" />
                  enabled
                </span>
                <span style={{ flex: 1 }} />
                <span
                  style={{
                    ...monoSm,
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  port {ep.port}
                </span>
              </div>

              <div
                className="as-block-code"
                style={{
                  padding: "10px 12px",
                  fontSize: 11,
                  marginBottom: 10,
                }}
              >
                <pre style={{ margin: 0 }}>{ep.connString}</pre>
              </div>

              <div
                style={{
                  fontSize: 12,
                  color: "var(--as-text-secondary)",
                }}
              >
                <span style={{ color: "var(--as-text-tertiary)" }}>SDKs:</span>{" "}
                {ep.sdks}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--as-text-secondary)",
                }}
              >
                <span style={{ color: "var(--as-text-tertiary)" }}>Security:</span>{" "}
                {ep.security}
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "var(--as-space-2)",
                  marginTop: 12,
                }}
              >
                <button
                  type="button"
                  className="as-btn as-btn--ghost as-btn--sm"
                >
                  <Ico name="copy" size={12} /> Connection string
                </button>
                <button
                  type="button"
                  className="as-btn as-btn--ghost as-btn--sm"
                >
                  Disable
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* IP allowlist + PrivateLink */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: "var(--as-space-4)",
          }}
        >
          <section className="as-card" style={{ overflow: "hidden" }}>
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">IP allowlist · 4 rules</h3>
                <div className="as-card-subtitle">
                  public exposure · CIDR-based
                </div>
              </div>
            </header>
            <DataTable<AllowlistRow>
              cols={[
                {
                  key: "cidr",
                  label: "CIDR",
                  width: "180px",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-text-primary)" }}>
                      {r.cidr}
                    </span>
                  ),
                },
                {
                  key: "description",
                  label: "Description",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-sans)",
                        fontSize: 12,
                      }}
                    >
                      {r.description}
                    </span>
                  ),
                },
                {
                  key: "createdBy",
                  label: "Created by",
                  width: "110px",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                      {r.createdBy}
                    </span>
                  ),
                },
                {
                  key: "when",
                  label: "When",
                  width: "110px",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                      {r.when}
                    </span>
                  ),
                },
                {
                  key: "actions",
                  label: "",
                  width: "36px",
                  render: () => (
                    <button
                      type="button"
                      className="as-btn as-btn--ghost as-btn--icon as-btn--sm"
                      aria-label="Remove rule"
                    >
                      <Ico name="x" size={12} />
                    </button>
                  ),
                },
              ]}
              rows={ALLOWLIST}
              rowKey={(r) => r.cidr}
              dense
              caption="IP allowlist"
            />
          </section>

          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">PrivateLink · VPC peering</h3>
                <div className="as-card-subtitle">2 acceptances</div>
              </div>
            </header>
            <div
              className="as-card-body"
              style={{ display: "flex", flexDirection: "column", gap: 6 }}
            >
              {PRIVATELINK.map(([k, v]) => (
                <div
                  key={k}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "120px 1fr",
                    gap: 8,
                    padding: "5px 0",
                    borderBottom: "1px solid var(--as-line-faint)",
                    fontSize: 12.5,
                  }}
                >
                  <span className="as-eyebrow">{k}</span>
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      color: "var(--as-text-secondary)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {v}
                  </span>
                </div>
              ))}
              <button
                type="button"
                className="as-btn as-btn--secondary as-btn--sm"
                style={{ marginTop: 12, alignSelf: "flex-start" }}
              >
                Manage peerings →
              </button>
            </div>
          </section>
        </div>
      </div>
    </ClusterShell>
  );
}
