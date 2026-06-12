/**
 * 06 · Clusters list
 *
 * The org-scope inventory page. Filter rail (env / cloud / region
 * chips + search) above a dense `DataTable` of every cluster — state,
 * version, p95, QPS, storage, env tag, and a per-row $/mo column so
 * spend is visible alongside the rest of the row.
 *
 * Destructive actions (pause, snapshot, etc.) are gated on the prod
 * tag in the real console; this static page surfaces the affordance
 * in the empty 0 selected state and the per-row `more` button.
 */

import Link from "next/link";
import { OrgShell } from "@/components/shells/OrgShell";
import { DataTable, Ico, PageHeader } from "@/components/atoms";
import { getClusters } from "@/lib/mock";

export default function ClustersListPage() {
  const clusters = getClusters();
  const regions = Array.from(new Set(clusters.map((c) => c.region)));
  const clouds = Array.from(
    new Set(clusters.map((c) => c.region.split(" ")[0] ?? ""))
  ).filter(Boolean);
  const envCounts = clusters.reduce<Record<string, number>>((acc, c) => {
    acc[c.env] = (acc[c.env] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <OrgShell active="clusters" crumbs={["acme", "Clusters"]}>
      <PageHeader
        eyebrow={`${clusters.length} clusters · ${regions.length} regions · ${clouds.length} clouds`}
        title="Clusters"
        sub="Filterable inventory. Bulk-tag, pause, or snapshot — destructive actions are gated on the prod tag."
        right={
          <>
            <button
              type="button"
              className="as-btn as-btn--ghost as-btn--sm"
              aria-label="Export inventory (v2)"
              disabled
              style={{ opacity: 0.5 }}
            >
              <Ico name="download" size={13} /> Export
            </button>
            <Link
              href="/clusters/create"
              className="as-btn as-btn--primary as-btn--sm"
              style={{ textDecoration: "none" }}
            >
              <Ico name="plus" size={13} /> Create cluster
            </Link>
          </>
        }
      />

      {/* Filter rail */}
      <div
        style={{
          display: "flex",
          gap: 8,
          padding: "12px 28px",
          borderBottom: "1px solid var(--as-line-faint)",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div className="as-input as-input--sm" style={{ width: 240 }}>
          <span style={{ color: "var(--as-text-tertiary)" }}>
            <Ico name="search" size={13} />
          </span>
          <input placeholder="Search by name, tag, ID…" />
        </div>
        <span className="as-chip as-chip--accent">all · {clusters.length}</span>
        {(["prod", "staging", "dev", "lab"] as const).map((env) =>
          envCounts[env] ? (
            <span key={env} className="as-chip">
              {env} · {envCounts[env]}
            </span>
          ) : null
        )}
        <span
          style={{
            width: 1,
            height: 18,
            background: "var(--as-line)",
            margin: "0 4px",
          }}
        />
        {clouds.map((c) => (
          <span key={c} className="as-chip">
            {c}
          </span>
        ))}
        {regions.map((r) => (
          <span key={r} className="as-chip">
            {r}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        <span
          className="as-eyebrow"
          style={{ color: "var(--as-text-tertiary)" }}
        >
          0 selected
        </span>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "0 28px" }}>
        <DataTable
          cols={[
            { key: "sel", label: "", width: "24px" },
            { key: "name", label: "Cluster", width: "minmax(140px, 1.2fr)" },
            { key: "region", label: "Region", width: "140px" },
            { key: "shape", label: "Shape", width: "80px" },
            { key: "state", label: "State", width: "120px" },
            { key: "version", label: "Version", width: "110px" },
            { key: "p95", label: "p95", width: "70px" },
            { key: "qps", label: "QPS", width: "70px" },
            { key: "storage", label: "Storage", width: "90px" },
            { key: "env", label: "Env", width: "80px" },
            { key: "cost", label: "$/mo", width: "80px", align: "right" },
            { key: "more", label: "", width: "36px" },
          ]}
          rows={clusters.map((c) => ({
            sel: (
              <span
                style={{
                  width: 14,
                  height: 14,
                  border: "1px solid var(--as-line-strong)",
                  borderRadius: 3,
                  display: "inline-block",
                }}
              />
            ),
            name: (
              <span
                style={{
                  fontFamily: "var(--as-font-mono)",
                  color: "var(--as-text-primary)",
                }}
              >
                {c.name}
              </span>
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
            shape: (
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>
                {c.shape}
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
            version: (
              <span
                style={{
                  fontFamily: "var(--as-font-mono)",
                  fontSize: 11,
                  color: "var(--as-text-secondary)",
                }}
              >
                {c.version}
              </span>
            ),
            p95: (
              <span
                style={{
                  fontFamily: "var(--as-font-mono)",
                  fontSize: 11,
                  color:
                    c.p95LatencyMs == null
                      ? "var(--as-text-tertiary)"
                      : "var(--as-text-primary)",
                }}
              >
                {c.p95LatencyMs == null ? "—" : `${c.p95LatencyMs} ms`}
              </span>
            ),
            qps: (
              <span
                style={{
                  fontFamily: "var(--as-font-mono)",
                  fontSize: 11,
                  color:
                    c.qps == null
                      ? "var(--as-text-tertiary)"
                      : "var(--as-text-primary)",
                }}
              >
                {c.qps == null ? "—" : `${c.qps}/s`}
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
            env: (
              <span className="as-chip" style={{ fontSize: 10 }}>
                {c.env}
              </span>
            ),
            cost: (
              <span
                style={{
                  fontFamily: "var(--as-font-mono)",
                  fontSize: 11,
                  color: "var(--as-text-primary)",
                }}
              >
                ${c.costPerMonth.toLocaleString()}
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
    </OrgShell>
  );
}
