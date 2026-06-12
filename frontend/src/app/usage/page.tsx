/**
 * 15 · Usage & quota
 *
 * Org-scoped view of metered units and quota consumption. Pairs
 * with Billing: Billing shows the $-conversion; Usage shows the
 * raw counters (queries, distance comp, storage GB-hours, etc.)
 * that *feed* the dollar amount, plus a per-cluster breakdown and
 * a quota rail so an org admin can see headroom before they hit
 * the contract cap.
 *
 * Top: 4 KPI cards (queries, distance comp, storage, embed API).
 * Middle: a per-cluster usage table on the left, a per-unit
 * sparkline rail on the right.
 * Bottom: a quota rail showing contract headroom per dimension.
 */

import { OrgShell } from "@/components/shells/OrgShell";
import {
  DataTable,
  Ico,
  KPI,
  MiniBars,
  PageHeader,
  Sparkline,
} from "@/components/atoms";
import { getBilling } from "@/lib/mock";

const QUOTA: ReadonlyArray<{
  readonly label: string;
  readonly used: number;
  readonly cap: number;
  readonly unit: string;
  readonly tone: "up" | "down" | "neutral";
}> = [
  { label: "queries · month", used: 48_200_000, cap: 100_000_000, unit: "48.2M / 100M", tone: "up" },
  { label: "vector distance · month", used: 312_000_000, cap: 1_000_000_000, unit: "312M / 1B", tone: "up" },
  { label: "storage GB-hours", used: 3_420_000, cap: 5_000_000, unit: "3.42M / 5M", tone: "neutral" },
  { label: "WAL bytes", used: 12_400_000_000, cap: 50_000_000_000, unit: "12.4 / 50 GB", tone: "up" },
  { label: "embedding API calls", used: 86_000, cap: 200_000, unit: "86k / 200k", tone: "neutral" },
  { label: "egress · cross-region", used: 0.84, cap: 5, unit: "0.84 / 5 GB", tone: "up" },
];

const PER_CLUSTER_USAGE: ReadonlyArray<{
  readonly cluster: string;
  readonly queries: string;
  readonly distance: string;
  readonly storage: string;
  readonly embed: string;
  readonly headroom: string;
}> = [
  { cluster: "acme-prod",     queries: "32.4M", distance: "212M",  storage: "218 MB",  embed: "42k",  headroom: "62% of cap" },
  { cluster: "acme-staging",  queries: "2.1M",  distance: "8.2M",  storage: "62 MB",   embed: "1.2k", headroom: "94% of cap" },
  { cluster: "acme-eu-prod",  queries: "8.8M",  distance: "61M",   storage: "180 MB",  embed: "0",    headroom: "78% of cap" },
  { cluster: "acme-dev",      queries: "412",   distance: "84k",   storage: "14 MB",   embed: "0",    headroom: "99% of cap" },
  { cluster: "embeddings-lab", queries: "4.2M",  distance: "30M",  storage: "42 MB",   embed: "42k",  headroom: "81% of cap" },
  { cluster: "acme-sandbox",  queries: "118",   distance: "12k",   storage: "8 MB",    embed: "0",    headroom: "99% of cap" },
];

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

export default function UsagePage() {
  const billing = getBilling();
  const { kpis, meteredUnits, clusterCosts } = billing;

  return (
    <OrgShell active="usage" crumbs={["acme", "Usage & quota"]}>
      <PageHeader
        eyebrow={billing.overview.period}
        title="Usage & quota"
        sub="The raw counters that feed billing. Every line traces to a system table. Quota headroom below — when the bar turns warn, you're close to the contract cap."
        right={
          <>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="download" size={13} /> Export CSV
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              <Ico name="bell" size={13} /> Set alerts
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
        {/* Top KPI strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 12,
          }}
        >
          {kpis.map((k) => (
            <KPI
              key={k.label}
              label={k.label}
              value={k.value}
              unit={k.unit}
              delta={k.delta}
              tone={k.tone}
            />
          ))}
        </div>

        {/* Per-cluster + per-unit */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.3fr 1fr",
            gap: 16,
            flex: 1,
            minHeight: 0,
          }}
        >
          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Per-cluster usage</h3>
                <div className="as-card-subtitle">
                  raw counters · current period
                </div>
              </div>
            </header>
            <div style={{ padding: "0 0 4px" }}>
              <DataTable
                cols={[
                  { key: "cluster", label: "Cluster", width: "minmax(140px, 1.2fr)" },
                  { key: "queries", label: "Queries", width: "100px", align: "right" },
                  { key: "distance", label: "Dist. comp.", width: "110px", align: "right" },
                  { key: "storage", label: "Storage", width: "100px", align: "right" },
                  { key: "embed", label: "Embed API", width: "90px", align: "right" },
                  { key: "headroom", label: "Headroom", width: "130px" },
                ]}
                rows={PER_CLUSTER_USAGE.map((r) => ({
                  cluster: (
                    <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                      {r.cluster}
                    </span>
                  ),
                  queries: <span style={{ ...mono, color: "var(--as-text-secondary)" }}>{r.queries}</span>,
                  distance: <span style={{ ...mono, color: "var(--as-modal-vector)" }}>{r.distance}</span>,
                  storage: <span style={{ ...mono, color: "var(--as-text-secondary)" }}>{r.storage}</span>,
                  embed: <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>{r.embed}</span>,
                  headroom: <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>{r.headroom}</span>,
                }))}
              />
            </div>
            <div
              style={{
                padding: "8px 16px 14px",
                fontFamily: "var(--as-font-mono)",
                fontSize: 10.5,
                color: "var(--as-text-tertiary)",
                display: "flex",
                gap: 16,
                borderTop: "1px solid var(--as-line-faint)",
              }}
            >
              <span>cluster costs ·</span>
              {clusterCosts.map((c) => (
                <span key={c.cluster}>
                  <span style={{ color: "var(--as-text-secondary)" }}>{c.cluster}</span>
                  {" "}
                  <span style={{ color: "var(--as-text-primary)" }}>{c.mtd}</span>
                </span>
              ))}
            </div>
          </section>

          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Metered units</h3>
                <div className="as-card-subtitle">
                  7d trend · before $-conversion
                </div>
              </div>
            </header>
            <div>
              {meteredUnits.slice(0, 6).map((u, i) => (
                <div
                  key={u.label}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto 130px",
                    alignItems: "center",
                    gap: 14,
                    padding: "10px 16px",
                    borderBottom:
                      i < 5 ? "1px solid var(--as-line-faint)" : 0,
                  }}
                >
                  <div>
                    <div
                      style={{
                        ...mono,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {u.label}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--as-text-tertiary)",
                      }}
                    >
                      {u.note}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-display)",
                      fontSize: 18,
                      fontWeight: 500,
                    }}
                  >
                    {u.total}
                  </div>
                  <MiniBars
                    data={u.series.slice(-24)}
                    w={130}
                    h={24}
                    title={u.label}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Quota rail */}
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Quota headroom · current contract</h3>
              <div className="as-card-subtitle">
                {"$5,000/mo contract · variable overage pricing past 100%"}
              </div>
            </div>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="ext" size={13} /> Adjust contract
            </button>
          </header>
          <div
            className="as-card-body"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: 18,
            }}
          >
            {QUOTA.map((q) => {
              const pct = Math.min(100, Math.round((q.used / q.cap) * 100));
              const barColor =
                pct > 90
                  ? "var(--as-warn)"
                  : pct > 75
                    ? "var(--as-accent)"
                    : "var(--as-success)";
              return (
                <div key={q.label}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      justifyContent: "space-between",
                      marginBottom: 4,
                    }}
                  >
                    <span
                      className="as-eyebrow"
                      style={{ color: "var(--as-text-tertiary)" }}
                    >
                      {q.label}
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: 11,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: 6,
                      background: "var(--as-line-faint)",
                      borderRadius: 3,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: barColor,
                        transition: "width var(--as-dur-base) var(--as-ease-default)",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: 10.5,
                      color: "var(--as-text-tertiary)",
                      marginTop: 4,
                    }}
                  >
                    {q.unit}
                  </div>
                </div>
              );
            })}
          </div>
          <div
            style={{
              padding: "10px 16px",
              borderTop: "1px solid var(--as-line-faint)",
              fontSize: 11.5,
              color: "var(--as-text-secondary)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
            suppressHydrationWarning
          >
            <Sparkline
              data={meteredUnits[0]?.series.slice(-30) ?? []}
              w={160}
              h={20}
            />
            <span>
              Aggregate daily queries · trailing 30d · smooth around the
              weekly cycle.
            </span>
          </div>
        </section>
      </div>
    </OrgShell>
  );
}
