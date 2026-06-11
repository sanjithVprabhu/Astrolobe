/**
 * 09 · Billing & usage
 *
 * Pre-bill counters from the metering subsystem. Every line is
 * traceable to a system table — no estimates, no projections on
 * the page (the forecast is shown next to the MTD value so the
 * relationship is obvious).
 *
 * Top: hero spend card (big display value + sparkline) flanked by
 * three lighter KPI cards (queries, vector distance comp, embedding
 * API calls).
 *
 * Bottom: per-cluster cost breakdown on the left, metered units
 * (raw counters before $-conversion, each with a mini sparkline) on
 * the right.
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

export default function BillingPage() {
  const billing = getBilling();
  const { overview, clusterCosts, meteredUnits, kpis } = billing;

  return (
    <OrgShell active="billing" crumbs={["acme", "Billing"]}>
      <PageHeader
        eyebrow={overview.period}
        title="Billing & usage"
        sub="Pre-bill counters from the metering subsystem. Every line is traceable to a system table — no estimates."
        right={
          <>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="download" size={13} /> Invoices
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              Set alert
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
        {/* Big KPI row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr 1fr 1fr",
            gap: 12,
          }}
        >
          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Spend · month-to-date</h3>
                <div className="as-card-subtitle">
                  forecast · contract · last month
                </div>
              </div>
              <span className="as-chip">{overview.currency}</span>
            </header>
            <div className="as-card-body">
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 14,
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: 44,
                    fontWeight: 500,
                    letterSpacing: "-0.018em",
                  }}
                >
                  ${overview.monthToDate.toLocaleString()}
                </span>
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 12,
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  · forecast ${overview.forecast.toLocaleString()} · contract $
                  {overview.contract.toLocaleString()}
                </span>
              </div>
              <div style={{ marginTop: 8 }}>
                <Sparkline
                  data={meteredUnits[0]?.series ?? []}
                  w={520}
                  h={48}
                  title="30-day spend"
                />
              </div>
            </div>
          </section>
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

        {/* Per-cluster + Per-unit */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: 16,
            flex: 1,
            minHeight: 0,
          }}
        >
          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Per-cluster breakdown</h3>
                <div className="as-card-subtitle">
                  USD · current period
                </div>
              </div>
            </header>
            <div style={{ padding: "0 0 4px" }}>
              <DataTable
                cols={[
                  { key: "cluster", label: "Cluster", width: "minmax(140px, 1.2fr)" },
                  { key: "compute", label: "Compute", width: "90px", align: "right" },
                  { key: "storage", label: "Storage", width: "90px", align: "right" },
                  { key: "egress", label: "Egress", width: "80px", align: "right" },
                  { key: "embedApi", label: "Embed API", width: "100px", align: "right" },
                  { key: "backup", label: "Backup", width: "80px", align: "right" },
                  { key: "mtd", label: "MTD", width: "90px", align: "right" },
                ]}
                rows={clusterCosts.map((r) => ({
                  cluster: (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: 12,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {r.cluster}
                    </span>
                  ),
                  compute: <Mono>{r.compute}</Mono>,
                  storage: <Mono>{r.storage}</Mono>,
                  egress: <Mono>{r.egress}</Mono>,
                  embedApi: <Mono>{r.embedApi}</Mono>,
                  backup: <Mono>{r.backup}</Mono>,
                  mtd: (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: 11,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {r.mtd}
                    </span>
                  ),
                }))}
              />
            </div>
          </section>

          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Metered units · all clusters</h3>
                <div className="as-card-subtitle">
                  raw counters · before $-conversion
                </div>
              </div>
            </header>
            <div>
              {meteredUnits.map((u, i) => (
                <div
                  key={u.label}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto 130px",
                    alignItems: "center",
                    gap: 14,
                    padding: "10px 16px",
                    borderBottom:
                      i < meteredUnits.length - 1
                        ? "1px solid var(--as-line-faint)"
                        : 0,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: 12,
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
      </div>
    </OrgShell>
  );
}

/** Mono secondary cell for the per-cluster cost breakdown. */
function Mono({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontFamily: "var(--as-font-mono)",
        fontSize: 11,
        color: "var(--as-text-secondary)",
      }}
    >
      {children}
    </span>
  );
}
