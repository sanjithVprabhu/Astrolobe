/**
 * 05 · Org dashboard
 *
 * The first thing an org operator sees in the morning. The page is
 * deliberately quiet when nothing is happening — a quiet day looks
 * quiet. The cluster health grid sits on the left, the active alert
 * + recent activity column on the right. Eyebrow carries the local
 * time, the headline has the editorial italic clause, four KPIs sit
 * under it.
 *
 * Wrapped in `OrgShell` (the org-scope layout: 248px sidebar, 56px
 * topbar, content slot). All visuals come from the `--as-*` tokens;
 * no inline hex values, no Tailwind.
 *
 * Client Component — the action buttons and the per-row cluster
 * links need to render `<Link>` elements (which is fine in a Server
 * Component too, but the row map also has dynamic hrefs that read
 * better in client space).
 */

"use client";

import Link from "next/link";
import { OrgShell } from "@/components/shells/OrgShell";
import { DataTable, Ico, KPI, PageHeader } from "@/components/atoms";
import { getClusters } from "@/lib/mock";

export default function DashboardPage() {
  const clusters = getClusters();

  return (
    <OrgShell active="dashboard" crumbs={["acme", "Dashboard"]}>
      <PageHeader
        eyebrow="acme · Tuesday 14:22 PT"
        title={
          <>
            Quiet across the fleet.&nbsp;
            <em
              style={{
                fontFamily: "var(--as-font-editorial)",
                fontStyle: "italic",
                fontWeight: 400,
                color: "var(--as-text-secondary)",
              }}
            >
              one upgrade in flight.
            </em>
          </>
        }
        right={
          <>
            <Link
              href="/members"
              className="as-btn as-btn--ghost as-btn--sm"
              style={{ textDecoration: "none" }}
            >
              <Ico name="plus" size={13} /> Invite member
            </Link>
            <Link
              href="/clusters/create"
              className="as-btn as-btn--primary as-btn--sm"
              style={{ textDecoration: "none" }}
            >
              <Ico name="plus" size={13} /> New cluster
            </Link>
          </>
        }
      />

      <div
        style={{
          flex: 1,
          padding: "20px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {/* KPI row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 12,
          }}
        >
          <KPI
            label="Clusters"
            value="4"
            delta="3 running · 1 paused"
            tone="neutral"
          />
          <KPI
            label="Active alerts"
            value="1"
            delta="upgrade · acme-eu-prod"
            tone="neutral"
          />
          <KPI
            label="QPS · org"
            value="96"
            unit="/s"
            delta="↑ 4% vs 24h"
            tone="up"
          />
          <KPI
            label="MTD spend"
            value="$2,840"
            delta="on track · $4,180 forecast"
            tone="neutral"
          />
        </div>

        {/* Two-col body */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: 16,
            flex: 1,
            minHeight: 0,
          }}
        >
          {/* Cluster grid */}
          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Cluster health</h3>
                <div className="as-card-subtitle">
                  last 1h · click a row to drill in
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <Link
                  href="/clusters"
                  className="as-btn as-btn--ghost as-btn--sm"
                  style={{ textDecoration: "none" }}
                >
                  All
                </Link>
                <Link
                  href="/clusters?env=production"
                  className="as-btn as-btn--ghost as-btn--sm"
                  style={{ textDecoration: "none" }}
                >
                  Production
                </Link>
              </div>
            </header>
            <div style={{ padding: "0 0 4px" }}>
              <DataTable
                cols={[
                  { key: "name", label: "Cluster", width: "minmax(140px, 1.2fr)" },
                  { key: "region", label: "Region" },
                  { key: "state", label: "State", width: "120px" },
                  { key: "lat", label: "p95 / errors", width: "120px" },
                  { key: "qps", label: "QPS", width: "80px" },
                  { key: "storage", label: "Storage", width: "100px" },
                  { key: "msg", label: "", width: "180px" },
                ]}
                rows={clusters.slice(0, 4).map((c) => {
                  const lat =
                    c.p95LatencyMs == null
                      ? "—"
                      : `${c.p95LatencyMs} ms / 0.4%`;
                  const q = c.qps == null ? "—" : `${c.qps} QPS`;
                  const upgradeMsg =
                    c.state === "upgrading"
                      ? "minor upgrade · 38s left"
                      : null;
                  return {
                    name: (
                      <Link
                        href={`/clusters/${c.name}/overview`}
                        style={{
                          fontFamily: "var(--as-font-mono)",
                          color: "var(--as-text-primary)",
                          textDecoration: "none",
                        }}
                      >
                        {c.name}
                      </Link>
                    ),
                    region: (
                      <span
                        style={{
                          fontFamily: "var(--as-font-mono)",
                          fontSize: 11,
                          color: "var(--as-text-secondary)",
                        }}
                      >
                        {c.region}
                      </span>
                    ),
                    state: (
                      <span
                        className={`as-chip ${
                          c.state === "running"
                            ? "as-chip--success"
                            : c.state === "upgrading"
                              ? "as-chip--warn"
                              : ""
                        }`}
                      >
                        <span className="as-chip-dot" /> {c.state}
                      </span>
                    ),
                    lat: (
                      <span
                        style={{
                          fontFamily: "var(--as-font-mono)",
                          fontSize: 11,
                          color:
                            lat === "—"
                              ? "var(--as-text-tertiary)"
                              : "var(--as-text-primary)",
                        }}
                      >
                        {lat}
                      </span>
                    ),
                    qps: (
                      <span
                        style={{
                          fontFamily: "var(--as-font-mono)",
                          fontSize: 11,
                          color:
                            q === "—"
                              ? "var(--as-text-tertiary)"
                              : "var(--as-text-primary)",
                        }}
                      >
                        {q}
                      </span>
                    ),
                    storage: (
                      <span
                        style={{
                          fontFamily: "var(--as-font-mono)",
                          fontSize: 11,
                          color: "var(--as-text-secondary)",
                        }}
                      >
                        {c.storageMb} MB
                      </span>
                    ),
                    msg: upgradeMsg ? (
                      <span
                        className="as-chip as-chip--warn"
                        style={{ fontSize: 10 }}
                      >
                        {upgradeMsg}
                      </span>
                    ) : (
                      <Ico name="chev_r" size={12} />
                    ),
                  };
                })}
              />
            </div>
          </section>

          {/* Activity + alert */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              minHeight: 0,
            }}
          >
            <section className="as-card">
              <header className="as-card-head">
                <div>
                  <h3 className="as-card-title">Active alerts</h3>
                  <div className="as-card-subtitle">
                    severity-ordered · 1 active
                  </div>
                </div>
              </header>
              <div className="as-card-body">
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    padding: "2px 0",
                  }}
                >
                  <span style={{ color: "var(--as-warn)", marginTop: 2 }}>
                    <Ico name="alert" size={14} />
                  </span>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      Minor upgrade running on{" "}
                      <span style={{ fontFamily: "var(--as-font-mono)" }}>
                        acme-eu-prod
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--as-text-tertiary)",
                        marginTop: 3,
                        fontFamily: "var(--as-font-mono)",
                      }}
                    >
                      started 4m ago · ~ 38s remaining · auto-applied window
                    </div>
                  </div>
                  <Link
                    href="/clusters/acme-eu-prod/overview"
                    className="as-btn as-btn--ghost as-btn--sm"
                    style={{ textDecoration: "none" }}
                  >
                    Open →
                  </Link>
                </div>
              </div>
            </section>

            <section className="as-card" style={{ flex: 1, minHeight: 0 }}>
              <header className="as-card-head">
                <div>
                  <h3 className="as-card-title">Recent activity</h3>
                  <div className="as-card-subtitle">
                    sourced from org audit log
                  </div>
                </div>
                <Link
                  href="/audit"
                  className="as-btn as-btn--ghost as-btn--sm"
                  style={{ textDecoration: "none" }}
                >
                  All →
                </Link>
              </header>
              <div style={{ overflow: "auto" }}>
                {[
                  [
                    "ALTER TABLE documents ADD COLUMN body_embedding_v2",
                    "sasha · 8 min ago",
                    "acme-prod",
                    "schema",
                  ],
                  [
                    "Granted role analyst to maya@acme.io",
                    "sasha · 32 min ago",
                    "acme-prod",
                    "grant",
                  ],
                  [
                    "Backup completed · 1.4 GB",
                    "system · 2h ago",
                    "acme-prod",
                    "backup",
                  ],
                  [
                    "Invited devon@acme.io as Cluster Operator",
                    "sasha · 6h ago",
                    "—",
                    "invite",
                  ],
                  [
                    "Config change · max_connections 1000 → 1500",
                    "ravi · 9h ago",
                    "acme-eu-prod",
                    "config",
                  ],
                ].map(([t, by, where, kind], i, arr) => (
                  <div
                    key={i}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "auto 1fr",
                      alignItems: "center",
                      gap: 12,
                      padding: "8px 16px",
                      borderBottom:
                        i < arr.length - 1
                          ? "1px solid var(--as-line-faint)"
                          : 0,
                      fontSize: 12,
                    }}
                  >
                    <span
                      className="as-chip"
                      style={{
                        textTransform: "lowercase",
                        fontSize: 10,
                        padding: "0 6px",
                      }}
                    >
                      {kind}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          color: "var(--as-text-primary)",
                        }}
                      >
                        {t}
                      </div>
                      <div
                        style={{
                          fontFamily: "var(--as-font-mono)",
                          fontSize: 10,
                          color: "var(--as-text-tertiary)",
                        }}
                      >
                        {by} · {where}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </OrgShell>
  );
}
