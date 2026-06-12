/**
 * 13 · Roles & permissions matrix
 *
 * The org-scope role matrix. Each role gets a row; each surface
 * (Members, Tokens, Clusters, Billing, Audit, Settings, Compliance)
 * gets a column with the role's privilege (R / RW / —). Most
 * org-roles map onto the same SIUDR vocabulary used at the cluster
 * scope — the matrix is the audit artifact for "who can do what".
 *
 * Below the matrix: a dashed v2 panel for *custom roles* (groups
 * of permissions that don't map to a built-in).
 */

import { OrgShell } from "@/components/shells/OrgShell";
import { DataTable, Ico, PageHeader } from "@/components/atoms";

const SURFACES: ReadonlyArray<readonly [string, string]> = [
  ["Members", "invite, change role, deactivate"],
  ["Tokens", "issue, revoke, scope"],
  ["Clusters", "create, pause, delete"],
  ["Billing", "view invoices, set alerts, change plan"],
  ["Audit", "read full org log, export"],
  ["Compliance", "upload BAA, view frameworks"],
  ["Settings", "edit org name, defaults, retention"],
  ["SSO", "configure IdP, force re-auth"],
];

const ROLES: ReadonlyArray<readonly [string, string]> = [
  ["Org owner", "1"],
  ["Org admin", "1"],
  ["Billing-only", "1"],
  ["Cluster operator", "3"],
  ["Read-only", "1"],
  ["Security", "v2"],
];

// Per-role privilege letters indexed by SURFACES (R / RW / —).
// Order must match SURFACES.
const PRIV: Readonly<Record<string, ReadonlyArray<string>>> = {
  "Org owner":      ["RW", "RW", "RW", "RW", "RW", "RW", "RW", "RW"],
  "Org admin":      ["RW", "RW", "RW", "R",  "RW", "RW", "RW", "RW"],
  "Billing-only":   ["R",  "—",  "—",  "RW", "—",  "—",  "—",  "—"],
  "Cluster operator": ["—", "—",  "RW", "—",  "R",  "—",  "—",  "—"],
  "Read-only":      ["R",  "—",  "R",  "R",  "R",  "R",  "—",  "—"],
  "Security":       ["R",  "—",  "—",  "—",  "RW", "RW", "R",  "RW"],
};

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

function cellColor(value: string): string {
  if (value === "RW") return "var(--as-accent)";
  if (value === "R") return "var(--as-text-secondary)";
  return "var(--as-text-tertiary)";
}

export default function RolesPage() {
  return (
    <OrgShell active="roles" crumbs={["acme", "Roles & permissions"]}>
      <PageHeader
        eyebrow="org-scope · 6 built-in roles · 1 custom (v2)"
        title="Roles & permissions"
        sub="The audit artifact for 'who can do what'. The matrix is enforced at the management plane, not at the data plane — that's RBAC's job."
        right={
          <>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="download" size={13} /> Export matrix
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              <Ico name="plus" size={13} /> New role
            </button>
          </>
        }
      />

      <div
        style={{
          flex: 1,
          padding: "16px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <section className="as-card" style={{ overflow: "hidden" }}>
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Permission matrix</h3>
              <div className="as-card-subtitle">
                role × surface · enforced at the management API
              </div>
            </div>
          </header>
          <div style={{ padding: "0 0 4px", overflow: "auto" }}>
            <DataTable
              cols={[
                {
                  key: "role",
                  label: "Role",
                  width: "minmax(180px, 1.4fr)",
                },
                {
                  key: "members",
                  label: "Members",
                  width: "100px",
                },
                ...SURFACES.map(([s, _]) => ({
                  key: s.toLowerCase().replace(/\s+/g, "-"),
                  label: s,
                  width: "minmax(110px, 1fr)",
                })),
              ]}
              rows={ROLES.map(([name, count]) => {
                const priv = PRIV[name] ?? [];
                const row: Record<string, React.ReactNode> = {
                  role: (
                    <span
                      style={{
                        ...monoSm,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {name}
                    </span>
                  ),
                  members: (
                    <span
                      style={{
                        ...monoSm,
                        color: "var(--as-text-tertiary)",
                      }}
                    >
                      {count}
                    </span>
                  ),
                };
                SURFACES.forEach(([s], i) => {
                  const v = priv[i] ?? "—";
                  row[s.toLowerCase().replace(/\s+/g, "-")] = (
                    <span
                      style={{
                        ...monoSm,
                        color: cellColor(v),
                        fontWeight:
                          v === "RW" ? "var(--as-weight-semibold)" : "normal",
                      }}
                    >
                      {v}
                    </span>
                  );
                });
                return row;
              })}
            />
          </div>
          <div
            style={{
              padding: "8px 16px 14px",
              fontFamily: "var(--as-font-mono)",
              fontSize: 11,
              color: "var(--as-text-tertiary)",
            }}
          >
            <span style={{ color: "var(--as-accent)" }}>RW</span> read + write
            {" · "}
            <span style={{ color: "var(--as-text-secondary)" }}>R</span> read
            only
            {" · "}
            <span>—</span> no access
          </div>
        </section>

        <section
          className="as-card"
          style={{
            borderStyle: "dashed",
            borderColor: "var(--as-line-strong)",
          }}
        >
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Custom roles · v2</h3>
              <div className="as-card-subtitle">
                group permissions into named roles beyond the built-in six
              </div>
            </div>
            <span
              className="as-chip"
              style={{ color: "var(--as-text-tertiary)" }}
            >
              ships with the v2 identity layer
            </span>
          </header>
          <div
            className="as-card-body"
            style={{ display: "flex", flexDirection: "column", gap: 10 }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 12,
                color: "var(--as-text-secondary)",
                lineHeight: 1.55,
              }}
            >
              Today the only way to scope a user is to pick a built-in role.
              Custom roles let you compose them — e.g. an <code style={{ fontFamily: "var(--as-font-mono)" }}>incident-responder</code> with
              audit:read, audit:export, and a 4-hour time-bound token.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="as-btn as-btn--ghost as-btn--sm"
                disabled
                style={{ opacity: 0.5 }}
              >
                Design custom role
              </button>
              <button
                className="as-btn as-btn--ghost as-btn--sm"
                disabled
                style={{ opacity: 0.5 }}
              >
                Request early access
              </button>
            </div>
          </div>
        </section>
      </div>
    </OrgShell>
  );
}
