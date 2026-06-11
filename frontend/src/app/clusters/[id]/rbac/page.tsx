/**
 * W8.4 · Roles & RBAC — privilege matrix
 *
 * 2-column body — role rail on the left (8 roles with member count),
 * privilege matrix on the right (rows are objects, columns are
 * roles, cells are SIUDR letters tinted by operation).
 *
 * Active sidebar id: "rbac".
 * Server Component — no client state.
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, Ico } from "@/components/atoms";
import { getRbac, PRIVILEGE_LEGEND } from "@/lib/mock";

const MATRIX_ROLES: ReadonlyArray<string> = [
  "ll_admin",
  "writer",
  "analyst",
  "analyst_finance",
  "readonly",
];

// Lowercase rest-of-word for the legend (S + elect, I + nsert, ...).
const LEGEND_REST: Readonly<Record<string, string>> = {
  S: "elect",
  I: "nsert",
  U: "pdate",
  D: "elete",
  R: "eferences",
};

const PRIV_OPERATION_COLORS: ReadonlyArray<string> = [
  "var(--as-modal-graph)",
  "var(--as-modal-relational)",
  "var(--as-modal-text)",
  "var(--as-critical)",
  "var(--as-accent)",
];

function isDenied(ch: string): boolean {
  return ch === "_";
}

function cellColor(ch: string, slot: number): string {
  if (isDenied(ch)) return "rgba(168, 171, 178, 0.18)";
  return PRIV_OPERATION_COLORS[slot] ?? "var(--as-text-secondary)";
}

export default async function RbacPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  const { roles, privilegeRows } = getRbac();

  return (
    <ClusterShell
      active="rbac"
      crumbs={["acme-prod", "Roles & RBAC", "Privilege matrix"]}
    >
      <PageHeader
        eyebrow="enforced at planning time · 8 roles · 4 inheritance edges"
        title="Roles & RBAC"
        sub="LL's RBAC is injected into the plan before execution. The privilege matrix is the most concentrated way to audit who can do what."
        right={
          <button type="button" className="as-btn as-btn--primary as-btn--sm">
            <Ico name="plus" size={13} /> New role
          </button>
        }
      />

      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "240px 1fr",
          minHeight: 0,
        }}
      >
        {/* Role rail */}
        <aside
          aria-label="Roles"
          style={{
            borderRight: "1px solid var(--as-line)",
            padding: "14px 12px",
            overflow: "auto",
            background: "var(--as-bg)",
          }}
        >
          <div
            className="as-eyebrow"
            style={{ padding: "0 8px 8px" }}
          >
            Roles
          </div>
          {roles.map((role) => {
            const active = role.name === "ll_admin";
            return (
              <div
                key={role.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "7px 10px",
                  borderRadius: "var(--as-radius-sm)",
                  background: active
                    ? "var(--as-surface-2)"
                    : "transparent",
                  color: active
                    ? "var(--as-text-primary)"
                    : "var(--as-text-secondary)",
                  fontSize: 12.5,
                }}
              >
                <Ico name="shield" size={12} />
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    flex: 1,
                    minWidth: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {role.name}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: "var(--as-text-tertiary)",
                    fontFamily: "var(--as-font-mono)",
                  }}
                >
                  {role.kind}
                </span>
                <span
                  className="as-count"
                  style={{ fontFamily: "var(--as-font-mono)" }}
                >
                  {role.memberCount}
                </span>
              </div>
            );
          })}
        </aside>

        {/* Privilege matrix */}
        <div
          style={{
            overflow: "auto",
            padding: "16px 28px",
          }}
        >
          <div className="as-eyebrow">Privilege matrix · role × object</div>
          <h2
            style={{
              margin: "4px 0 14px",
              fontFamily: "var(--as-font-display)",
              fontSize: 18,
              fontWeight: "var(--as-weight-medium)",
              color: "var(--as-text-primary)",
            }}
          >
            Database orders-prod
          </h2>

          <div
            style={{
              overflow: "auto",
              border: "1px solid var(--as-line)",
              borderRadius: "var(--as-radius-md)",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontFamily: "var(--as-font-mono)",
                fontSize: 11.5,
              }}
            >
              <thead>
                <tr>
                  <th
                    style={{
                      padding: "10px 14px",
                      textAlign: "left",
                      borderBottom: "1px solid var(--as-line)",
                      background: "var(--as-bg)",
                      position: "sticky",
                      top: 0,
                      color: "var(--as-text-tertiary)",
                      fontSize: 10,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      fontWeight: "var(--as-weight-regular)",
                    }}
                  >
                    Object
                  </th>
                  {MATRIX_ROLES.map((r) => (
                    <th
                      key={r}
                      style={{
                        padding: "10px 8px",
                        textAlign: "center",
                        borderBottom: "1px solid var(--as-line)",
                        background: "var(--as-bg)",
                        position: "sticky",
                        top: 0,
                        color: "var(--as-text-secondary)",
                        fontSize: 10,
                        fontWeight: "var(--as-weight-regular)",
                      }}
                    >
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {privilegeRows.map((row) => (
                  <tr
                    key={row.object}
                    style={{ borderBottom: "1px solid var(--as-line-faint)" }}
                  >
                    <td
                      style={{
                        padding: "8px 14px",
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {row.object}
                    </td>
                    {row.privileges.map((cell, j) => {
                      const allDenied = cell
                        .split("")
                        .every((ch) => isDenied(ch));
                      return (
                        <td
                          key={j}
                          style={{
                            padding: "8px 8px",
                            textAlign: "center",
                            color: allDenied
                              ? "var(--as-text-tertiary)"
                              : "var(--as-text-secondary)",
                            letterSpacing: 1,
                          }}
                        >
                          {cell.split("").map((ch, k) => (
                            <span key={k} style={{ color: cellColor(ch, k) }}>
                              {ch}
                            </span>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              marginTop: 10,
              fontFamily: "var(--as-font-mono)",
              fontSize: 11,
              color: "var(--as-text-tertiary)",
              letterSpacing: 0,
            }}
          >
            {PRIVILEGE_LEGEND.map((p, i) => (
              <React.Fragment key={p.letter}>
                <span style={{ color: PRIV_OPERATION_COLORS[i] }}>{p.letter}</span>
                {LEGEND_REST[p.letter]}
                {i < PRIVILEGE_LEGEND.length - 1 ? " · " : ""}
              </React.Fragment>
            ))}
            <span> · &quot;_&quot; = denied</span>
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}
