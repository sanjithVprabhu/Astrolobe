/**
 * W8.3 · Cluster users (database principals)
 *
 * Distinct from console org members — these are SCRAM / API-key
 * principals that connect over wire. PageHeader, a DataTable of
 * users (auth, roles, sessions, last sign-in, failed, created),
 * and a detail card for `backend_writer` showing its API keys
 * and the wire-protocol fine print.
 *
 * Active sidebar id: "users".
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, DataTable, Ico } from "@/components/atoms";

interface UserRow {
  readonly user: string;
  readonly auth: string;
  readonly roles: string;
  readonly sessions: string;
  readonly lastSignIn: string;
  readonly failed: string;
  readonly created: string;
}

const USERS: ReadonlyArray<UserRow> = [
  { user: "sasha",          auth: "password + api_key", roles: "ll_admin, owner",                  sessions: "2",  lastSignIn: "8m ago",   failed: "0", created: "2026-08-12" },
  { user: "ravi",           auth: "password",           roles: "ll_admin",                          sessions: "0",  lastSignIn: "5h ago",   failed: "0", created: "2026-08-15" },
  { user: "analyst_ro",     auth: "password",           roles: "analyst (SELECT only)",            sessions: "12", lastSignIn: "now",      failed: "2", created: "2026-08-22" },
  { user: "backend_writer", auth: "api_key",            roles: "writer · scoped to documents",     sessions: "4",  lastSignIn: "now",      failed: "0", created: "2026-09-04" },
  { user: "embed_worker",   auth: "api_key",            roles: "internal · ll_system",             sessions: "8",  lastSignIn: "now",      failed: "0", created: "2026-09-04" },
  { user: "external_dash",  auth: "password",           roles: "analyst (SELECT only)",            sessions: "0",  lastSignIn: "12d ago",  failed: "8", created: "2026-09-18" },
  { user: "legacy_v0",      auth: "password",           roles: "—",                                 sessions: "0",  lastSignIn: "—",        failed: "—", created: "2026-04-12" },
];

const API_KEYS: ReadonlyArray<readonly [string, "active" | "revoked", string, string]> = [
  ["prod-2026-09", "active",  "ll_writer_v1_4Aj9KqBp8z2X…", "32 days ago"],
  ["prod-2026-04", "revoked", "ll_writer_v1_8Hx7TqPnRkV…", "6 months ago"],
];

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};
const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

function failedColor(v: string): string {
  const n = Number(v);
  if (Number.isNaN(n)) return "var(--as-text-tertiary)";
  if (n > 5) return "var(--as-warn)";
  if (n === 0) return "var(--as-text-tertiary)";
  return "var(--as-text-secondary)";
}

export default async function ClusterUsersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;

  return (
    <ClusterShell active="users" crumbs={["acme-prod", "Users"]}>
      <PageHeader
        eyebrow="LL database users · distinct from console org members"
        title="Users"
        sub="Principals that connect over gRPC or Postgres wire. SCRAM-SHA-256 over wire — credentials never traverse in plaintext."
        right={
          <button type="button" className="as-btn as-btn--primary as-btn--sm">
            <Ico name="plus" size={13} /> Create user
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
        <DataTable<UserRow>
          cols={[
            {
              key: "user",
              label: "User",
              width: "minmax(140px, 1fr)",
              render: (r) => <span style={{ ...mono, fontSize: 12, color: "var(--as-text-primary)" }}>{r.user}</span>,
            },
            {
              key: "auth",
              label: "Auth",
              width: "170px",
              render: (r) => (
                <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>{r.auth}</span>
              ),
            },
            {
              key: "roles",
              label: "Roles",
              render: (r) => <span style={monoSm}>{r.roles}</span>,
            },
            {
              key: "sessions",
              label: "Sessions",
              width: "90px",
              render: (r) => (
                <span
                  style={{
                    ...monoSm,
                    color: r.sessions === "0"
                      ? "var(--as-text-tertiary)"
                      : "var(--as-text-primary)",
                  }}
                >
                  {r.sessions}
                </span>
              ),
            },
            {
              key: "lastSignIn",
              label: "Last sign-in",
              width: "110px",
              render: (r) => (
                <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>{r.lastSignIn}</span>
              ),
            },
            {
              key: "failed",
              label: "Failed (24h)",
              width: "120px",
              render: (r) => (
                <span style={{ ...monoSm, color: failedColor(r.failed) }}>{r.failed}</span>
              ),
            },
            {
              key: "created",
              label: "Created",
              width: "110px",
              render: (r) => (
                <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>{r.created}</span>
              ),
            },
          ]}
          rows={USERS}
          rowKey={(r) => r.user}
          caption="Cluster users"
        />

        {/* Detail card — backend_writer */}
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Detail · backend_writer</h3>
              <div className="as-card-subtitle">API key · scoped role</div>
            </div>
          </header>
          <div
            className="as-card-body"
            style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 20 }}
          >
            <div>
              <div
                className="as-eyebrow"
                style={{ marginBottom: 10 }}
              >
                API keys · 2
              </div>
              <div
                style={{
                  border: "1px solid var(--as-line)",
                  borderRadius: "var(--as-radius-sm)",
                  overflow: "hidden",
                }}
              >
                {API_KEYS.map(([n, st, k, c], i) => (
                  <div
                    key={n}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "auto 1fr auto",
                      alignItems: "center",
                      gap: 12,
                      padding: "10px 14px",
                      borderBottom:
                        i < API_KEYS.length - 1 ? "1px solid var(--as-line-faint)" : 0,
                    }}
                  >
                    <span style={{ ...mono, fontSize: 12 }}>{n}</span>
                    <span
                      style={{
                        ...monoSm,
                        color: "var(--as-text-tertiary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {k}
                    </span>
                    <span
                      className={`as-chip ${st === "active" ? "as-chip--success" : "as-chip--critical"}`}
                    >
                      {st}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="as-btn as-btn--secondary as-btn--sm"
                style={{ marginTop: 10 }}
              >
                <Ico name="plus" size={12} /> Create API key
              </button>
            </div>

            <div>
              <div
                className="as-eyebrow"
                style={{ marginBottom: 10 }}
              >
                Recent failed auth · security signal
              </div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)", lineHeight: 1.55 }}>
                None in the last 24h. Brute-force backoff kicks in at 5
                failures within 1 minute from the same source IP.
              </div>
              <div
                className="as-eyebrow"
                style={{ marginTop: 16, marginBottom: 8 }}
              >
                Wire protocol
              </div>
              <div
                style={{
                  ...mono,
                  color: "var(--as-text-secondary)",
                  lineHeight: 1.6,
                }}
              >
                Connects over{" "}
                <span style={{ color: "var(--as-text-primary)" }}>native gRPC</span>{" "}
                with API key.
                <br />
                Postgres wire would negotiate{" "}
                <span style={{ color: "var(--as-text-primary)" }}>SCRAM-SHA-256</span>.
                <br />
                <span style={{ color: "var(--as-warn)" }}>OAuth/OIDC · mTLS — v2.</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </ClusterShell>
  );
}
