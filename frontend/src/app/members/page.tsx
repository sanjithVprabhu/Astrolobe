/**
 * 08 · Members & teams
 *
 * Console identity at the org scope. Database users (the SQL
 * principals) live at the cluster scope, not here — the page
 * header surfaces that distinction so an operator doesn't get
 * confused.
 *
 * Layout: members table on the left, role-summary rail on the
 * right. The MFA column tints `--as-warn` when null — a small
 * but pointed security cue. Below the role summary, a dashed
 * v2 placeholder for the upcoming Teams feature.
 */

import Link from "next/link";
import { OrgShell } from "@/components/shells/OrgShell";
import { DataTable, Ico, PageHeader } from "@/components/atoms";
import { getMembers } from "@/lib/mock";

const ROLE_SUMMARIES: ReadonlyArray<readonly [string, string, string]> = [
  ["Org owner", "1", "everything"],
  ["Org admin", "1", "members, clusters, billing"],
  ["Cluster operator", "3", "operate clusters they're scoped to"],
  ["Read-only", "1", "no writes, no config"],
  ["Billing-only", "1", "billing tab + invoices"],
] as const;

export default function MembersPage() {
  const members = getMembers();
  const pending = members.filter((m) => m.status === "pending").length;
  const noMfa = members.filter((m) => m.mfa == null).length;

  return (
    <OrgShell active="members" crumbs={["acme", "Members & teams"]}>
      <PageHeader
        eyebrow={`${members.length} members · 0 teams (v2)`}
        title="Members & teams"
        sub="Console identity. Database users for SQL access live at the cluster scope."
        right={
          <>
            <Link
              href="/roles"
              className="as-btn as-btn--ghost as-btn--sm"
              style={{ textDecoration: "none" }}
            >
              Bulk roles
            </Link>
            <Link
              href="/invite"
              className="as-btn as-btn--primary as-btn--sm"
              style={{ textDecoration: "none" }}
            >
              <Ico name="plus" size={13} /> Invite
            </Link>
          </>
        }
      />

      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "1fr 320px",
          minHeight: 0,
        }}
      >
        <div style={{ overflow: "auto", padding: "0 28px" }}>
          <div
            style={{
              display: "flex",
              gap: 8,
              padding: "12px 0",
              alignItems: "center",
            }}
          >
            <div className="as-input as-input--sm" style={{ width: 220 }}>
              <span style={{ color: "var(--as-text-tertiary)" }}>
                <Ico name="search" size={13} />
              </span>
              <input placeholder="Search members…" />
            </div>
            <span className="as-chip as-chip--accent">
              all · {members.length}
            </span>
            <span className="as-chip">pending · {pending}</span>
            <span className="as-chip">no MFA · {noMfa}</span>
          </div>

          <DataTable
            cols={[
              { key: "initials", label: "", width: "44px" },
              { key: "name", label: "Name", width: "minmax(160px, 1.2fr)" },
              { key: "email", label: "Email", width: "minmax(180px, 1.4fr)" },
              { key: "role", label: "Role", width: "150px" },
              { key: "status", label: "Status", width: "120px" },
              { key: "lastSignIn", label: "Last sign-in", width: "120px" },
              { key: "mfa", label: "MFA", width: "80px" },
              { key: "more", label: "", width: "36px" },
            ]}
            rows={members.map((m) => ({
              initials: (
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "var(--as-radius-full)",
                    background: "var(--as-surface-3)",
                    display: "grid",
                    placeItems: "center",
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 11,
                    color: "var(--as-text-secondary)",
                  }}
                >
                  {m.initials}
                </div>
              ),
              name: (
                <span
                  style={{
                    color:
                      m.status === "pending"
                        ? "var(--as-text-tertiary)"
                        : "var(--as-text-primary)",
                  }}
                >
                  {m.name}
                </span>
              ),
              email: (
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 11,
                    color: "var(--as-text-secondary)",
                  }}
                >
                  {m.email}
                </span>
              ),
              role: <span className="as-chip">{m.role}</span>,
              status: (
                <span
                  className={`as-chip ${
                    m.status === "active"
                      ? "as-chip--success"
                      : "as-chip--warn"
                  }`}
                >
                  <span className="as-chip-dot" />
                  {m.status}
                </span>
              ),
              lastSignIn: (
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 11,
                    color: "var(--as-text-secondary)",
                  }}
                >
                  {m.lastSignIn}
                </span>
              ),
              mfa: (
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 11,
                    color:
                      m.mfa == null
                        ? "var(--as-warn)"
                        : "var(--as-success)",
                  }}
                >
                  {m.mfa ?? "—"}
                </span>
              ),
              more: (
                <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm">
                  <Ico name="more" size={14} />
                </button>
              ),
            }))}
          />
        </div>

        {/* Right rail — role summary */}
        <aside
          style={{
            borderLeft: "1px solid var(--as-line)",
            padding: "20px 22px",
            display: "flex",
            flexDirection: "column",
            gap: 16,
            background: "var(--as-bg)",
          }}
        >
          <div>
            <div className="as-eyebrow" style={{ marginBottom: 8 }}>
              Predefined roles
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              {ROLE_SUMMARIES.map(([n, c, d]) => (
                <div
                  key={n}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "8px 10px",
                    border: "1px solid var(--as-line)",
                    borderRadius: "var(--as-radius-sm)",
                    background: "var(--as-surface-1)",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12.5 }}>{n}</div>
                    <div
                      style={{
                        fontSize: 10,
                        fontFamily: "var(--as-font-mono)",
                        color: "var(--as-text-tertiary)",
                      }}
                    >
                      {d}
                    </div>
                  </div>
                  <span className="as-count">{c}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              padding: 14,
              border: "1px dashed var(--as-line-strong)",
              borderRadius: "var(--as-radius-md)",
            }}
          >
            <div
              className="as-eyebrow"
              style={{
                color: "var(--as-text-tertiary)",
                marginBottom: 6,
              }}
            >
              Teams · v2
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--as-text-secondary)",
                lineHeight: 1.55,
              }}
            >
              Group members by team for easier role assignment and cluster
              scoping. Shipping with the v2 identity layer.
            </div>
            <button
              className="as-btn as-btn--ghost as-btn--sm"
              style={{ marginTop: 10 }}
              disabled
            >
              Request early access
            </button>
          </div>
        </aside>
      </div>
    </OrgShell>
  );
}
