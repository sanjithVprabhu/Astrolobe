/**
 * W8.5 · Row-level security
 *
 * Policies table on the left (table, policy, operation, roles,
 * predicate, created) plus an effective-policy tester on the right
 * rail that previews the predicate the planner will inject.
 *
 * Active sidebar id: "rls".
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, DataTable, Ico } from "@/components/atoms";

interface PolicyRow {
  readonly table: string;
  readonly policy: string;
  readonly operation: string;
  readonly roles: string;
  readonly predicate: string;
  readonly created: string;
}

const POLICIES: ReadonlyArray<PolicyRow> = [
  {
    table: "sessions",
    policy: "tenant_isolation",
    operation: "ALL",
    roles: "all except ll_admin",
    predicate: "tenant_id = current_setting('app.current_tenant_id')",
    created: "2026-09-04",
  },
  {
    table: "documents",
    policy: "tenant_isolation",
    operation: "SELECT",
    roles: "all except ll_admin",
    predicate: "tenant_id = current_setting('app.current_tenant_id')",
    created: "2026-09-04",
  },
  {
    table: "documents",
    policy: "draft_writer_only",
    operation: "INSERT",
    roles: "writer",
    predicate: "team = current_user_team()",
    created: "2026-09-12",
  },
  {
    table: "documents",
    policy: "no_delete_finance",
    operation: "DELETE",
    roles: "writer",
    predicate: "team != 'Finance'",
    created: "2026-10-02",
  },
  {
    table: "users",
    policy: "self_only",
    operation: "SELECT",
    roles: "analyst, readonly",
    predicate: "id = current_user_id()",
    created: "2026-09-04",
  },
  {
    table: "audit_log",
    policy: "team_visible",
    operation: "SELECT",
    roles: "analyst",
    predicate:
      "target_team = current_user_team() OR actor = current_user",
    created: "2026-10-22",
  },
];

const PLANNER_OUTPUT = `WHERE (created_at > now() - interval '1d')
  AND (tenant_id = 'acme_eu')          -- tenant_isolation
  AND (
        target_team = 'Engineering'
     OR actor = 'analyst_ro'
  )                                   -- team_visible`;

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};
const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

export default async function RlsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;

  return (
    <ClusterShell active="rls" crumbs={["acme-prod", "Row-level security"]}>
      <PageHeader
        eyebrow="injected at planning time · 14 policies · 4 tables"
        title="Row-level security"
        sub="Tenant isolation is a one-click template. The effective-policy tester previews exactly the predicate the planner will add."
        right={
          <>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              Tenant isolation template
            </button>
            <button type="button" className="as-btn as-btn--primary as-btn--sm">
              <Ico name="plus" size={13} /> New policy
            </button>
          </>
        }
      />

      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "1fr 380px",
          minHeight: 0,
        }}
      >
        <div style={{ overflow: "auto", padding: "16px 28px" }}>
          <DataTable<PolicyRow>
            cols={[
              {
                key: "table",
                label: "Table",
                width: "130px",
                render: (r) => <span style={mono}>{r.table}</span>,
              },
              {
                key: "policy",
                label: "Policy",
                width: "170px",
                render: (r) => (
                  <span style={{ ...mono, color: "var(--as-accent)" }}>
                    {r.policy}
                  </span>
                ),
              },
              {
                key: "operation",
                label: "Operation",
                width: "100px",
                render: (r) => (
                  <span className="as-chip" style={{ fontSize: 10 }}>
                    {r.operation}
                  </span>
                ),
              },
              {
                key: "roles",
                label: "Roles",
                width: "150px",
                render: (r) => (
                  <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                    {r.roles}
                  </span>
                ),
              },
              {
                key: "predicate",
                label: "Predicate",
                width: "minmax(160px, 1fr)",
                render: (r) => (
                  <span
                    style={{
                      ...monoSm,
                      color: "var(--as-text-primary)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      maxWidth: 320,
                      display: "block",
                    }}
                  >
                    {r.predicate}
                  </span>
                ),
              },
              {
                key: "created",
                label: "Created",
                width: "110px",
                render: (r) => (
                  <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                    {r.created}
                  </span>
                ),
              },
            ]}
            rows={POLICIES}
            rowKey={(r) => `${r.table}-${r.policy}-${r.operation}`}
            caption="RLS policies"
          />
        </div>

        <aside
          style={{
            borderLeft: "1px solid var(--as-line)",
            padding: "16px 22px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
            overflow: "auto",
            background: "var(--as-bg)",
          }}
        >
          <div className="as-eyebrow">Effective-policy tester</div>

          <div className="as-field">
            <label className="as-label">As user</label>
            <div className="as-input as-input--sm">
              <input
                readOnly
                defaultValue="analyst_ro · tenant=acme_eu"
              />
            </div>
          </div>

          <div className="as-field">
            <label className="as-label">Query</label>
            <div
              className="as-block-code"
              style={{ padding: "8px 10px", fontSize: 11.5 }}
            >
              <pre style={{ margin: 0 }}>
                SELECT * FROM sessions WHERE created_at &gt; now() - interval &apos;1d&apos;
              </pre>
            </div>
          </div>

          <button
            type="button"
            className="as-btn as-btn--secondary as-btn--sm"
          >
            Run · preview predicates
          </button>

          <div style={{ marginTop: 6 }}>
            <div
              className="as-eyebrow"
              style={{ marginBottom: 8 }}
            >
              Planner-injected predicate
            </div>
            <div
              className="as-block-code"
              style={{
                padding: "10px 12px",
                fontSize: 11.5,
                lineHeight: 1.55,
              }}
            >
              <pre style={{ margin: 0 }}>{PLANNER_OUTPUT}</pre>
            </div>
            <div
              style={{
                marginTop: 10,
                padding: "10px 12px",
                border: "1px solid var(--as-success)",
                borderRadius: "var(--as-radius-sm)",
                background:
                  "color-mix(in srgb, var(--as-success) 8%, transparent)",
                fontSize: 12,
                color: "var(--as-text-primary)",
                display: "flex",
                gap: "var(--as-space-2)",
                alignItems: "flex-start",
              }}
            >
              <span style={{ color: "var(--as-success)" }}>
                <Ico name="check" size={12} />
              </span>
              <span>
                Query permitted with 2 row-level predicates folded into
                the plan.{" "}
                <span style={{ color: "var(--as-text-tertiary)" }}>
                  cost +18 estimated
                </span>
              </span>
            </div>
          </div>
        </aside>
      </div>
    </ClusterShell>
  );
}
