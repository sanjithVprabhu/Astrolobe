/**
 * W6.1 · Cluster Overview
 *
 * The daily-surface for a cluster — status strip (shape / region / LSN /
 * uptime / last backup), the four golden signals, the five *Astrolabe
 * signals* (the LL-native KPIs an experienced operator actually watches),
 * and a bottom row of recent slow queries + recent schema changes.
 *
 * Server Component — no client state. The `id` param is the cluster slug
 * (e.g. "acme-prod"). All data below is mocked per the W6.1 brief; a
 * future task will wire this to the W3.2 fetcher.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { KPI, Sparkline, MiniBars, DataTable } from "@/components/atoms";

/* ---------------------------------------------------------------------
   Mock data — what an operator would see in production
   ------------------------------------------------------------------- */

const qpsSeries = [62, 70, 78, 82, 78, 84, 90, 88, 86, 92, 94, 98, 96, 88, 86, 90];
const latSeries = [28, 31, 32, 30, 33, 35, 34, 36, 38, 35, 32, 34, 36, 38, 40, 32];
const errSeries = [0.2, 0.3, 0.2, 0.4, 0.3, 0.5, 0.3, 0.4, 0.6, 0.4, 0.3, 0.4, 0.4, 0.5, 0.4, 0.4];

type SlowQuery = {
  when: string;
  hash: string;
  duration: string;
  query: string;
};

const slowQueries: readonly SlowQuery[] = [
  { when: "6m ago", hash: "q_8a3f12", duration: "2.41 s", query: "WITH ranked AS (SELECT id, body <-> EMBED($1) AS d, ts_rank(...) ..." },
  { when: "18m ago", hash: "q_d1ee44", duration: "1.82 s", query: "SELECT u.id, COUNT(*) FROM users u JOIN PATH (u -[author]-> docu..." },
  { when: "31m ago", hash: "q_8a3f12", duration: "1.34 s", query: "WITH ranked AS (SELECT id, body <-> EMBED($1) AS d, ts_rank(...) ..." },
  { when: "44m ago", hash: "q_2bc903", duration: "1.12 s", query: "SELECT * FROM documents WHERE title MATCH 'q4 close' ORDER BY ..." },
  { when: "52m ago", hash: "q_a1109b", duration: "1.08 s", query: "EXPLAIN ANALYZE SELECT id, body FROM documents WHERE team = $1..." },
];

const schemaChanges: ReadonlyArray<readonly [string, string]> = [
  ["ALTER TABLE documents ADD COLUMN body_embedding_v2", "sasha · 8m ago"],
  ["CREATE INDEX idx_documents_team ON documents (team)", "ravi · 38m ago"],
  ["ALTER COLUMN body_embedding ADD MIGRATION TO MODEL …", "sasha · 1h ago"],
  ["CREATE POLICY tenant_isolation ON sessions", "devon · 4h ago"],
  ["CREATE TABLE audit_log_partition_2026_11", "system · 9h ago"],
  ["ALTER TABLE users ADD ROW REF org_id → organizations", "maya · 1d ago"],
];

const saturationRows: ReadonlyArray<readonly [string, string, number]> = [
  ["CPU", "42%", 42],
  ["Memory", "61%", 61],
  ["Buffer pool hit", "94%", 94],
  ["Disk", "22%", 22],
];

/* ---------------------------------------------------------------------
   Page
   ------------------------------------------------------------------- */

export default async function ClusterOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const clusterLabel = id || "acme-prod";

  return (
    <ClusterShell
      active="overview"
      crumbs={[clusterLabel, "Overview"]}
      snapshot="0x7F4B91"
      live
    >
      <div
        style={{
          flex: 1,
          padding: "var(--as-space-7) var(--as-space-8)",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-6)",
          minHeight: 0,
        }}
      >
        {/* Status strip — the chrome that names this cluster. */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--as-space-6)",
            padding: "var(--as-space-4) var(--as-space-6)",
            border: "1px solid var(--as-line)",
            borderRadius: "var(--as-radius-md)",
            background: "var(--as-surface-1)",
            flexWrap: "wrap",
          }}
        >
          <span className="as-chip as-chip--success">
            <span className="as-chip-dot" /> running
          </span>
          <span style={{ fontSize: "var(--as-text-13)" }}>
            <span style={{ color: "var(--as-text-tertiary)" }}>shape&nbsp;</span>
            Prod-M · 16/64 · 2 TB io2
          </span>
          <span
            aria-hidden="true"
            style={{ width: 1, height: 16, background: "var(--as-line)" }}
          />
          <span style={{ fontSize: "var(--as-text-13)" }}>
            <span style={{ color: "var(--as-text-tertiary)" }}>region&nbsp;</span>
            AWS us-west-2 · az1
          </span>
          <span
            aria-hidden="true"
            style={{ width: 1, height: 16, background: "var(--as-line)" }}
          />
          <span
            style={{
              fontSize: "var(--as-text-13)",
              fontFamily: "var(--as-font-mono)",
            }}
          >
            <span style={{ color: "var(--as-text-tertiary)" }}>lsn&nbsp;</span>
            0x7F4B91A2
          </span>
          <span
            aria-hidden="true"
            style={{ width: 1, height: 16, background: "var(--as-line)" }}
          />
          <span style={{ fontSize: "var(--as-text-13)" }}>
            <span style={{ color: "var(--as-text-tertiary)" }}>uptime&nbsp;</span>
            18d 4h
          </span>
          <span style={{ flex: 1 }} />
          <span
            style={{
              fontSize: "var(--as-text-12)",
              color: "var(--as-text-tertiary)",
            }}
          >
            last backup 02:00 PT · 11h ago
          </span>
          <button className="as-btn as-btn--secondary as-btn--sm">
            Snapshot now
          </button>
        </div>

        {/* Golden signals — the four cards operators glance at. */}
        <section>
          <div
            className="as-eyebrow"
            style={{ marginBottom: "var(--as-space-4)" }}
          >
            Golden signals · last hour
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "var(--as-space-5)",
            }}
          >
            {/* Query latency */}
            <div className="as-card" style={{ padding: "var(--as-space-6)" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: "var(--as-space-4)",
                  marginBottom: "var(--as-space-3)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-sans)",
                      fontSize: "var(--as-text-13)",
                      fontWeight: "var(--as-weight-semibold)",
                      color: "var(--as-text-primary)",
                    }}
                  >
                    Query latency
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: "var(--as-text-11)",
                      color: "var(--as-text-tertiary)",
                      marginTop: 2,
                    }}
                  >
                    p50 / p95 / p99
                  </div>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "var(--as-space-6)",
                  marginBottom: "var(--as-space-3)",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: "var(--as-text-28)",
                    fontWeight: "var(--as-weight-medium)",
                  }}
                >
                  32
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: "var(--as-text-12)",
                      color: "var(--as-text-tertiary)",
                      marginLeft: "var(--as-space-2)",
                    }}
                  >
                    ms
                  </span>
                </span>
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: "var(--as-text-11)",
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  p95 84 · p99 118
                </span>
              </div>
              <Sparkline data={latSeries} w={260} h={36} />
            </div>

            {/* Throughput */}
            <div className="as-card" style={{ padding: "var(--as-space-6)" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: "var(--as-space-4)",
                  marginBottom: "var(--as-space-3)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-sans)",
                      fontSize: "var(--as-text-13)",
                      fontWeight: "var(--as-weight-semibold)",
                      color: "var(--as-text-primary)",
                    }}
                  >
                    Throughput
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: "var(--as-text-11)",
                      color: "var(--as-text-tertiary)",
                      marginTop: 2,
                    }}
                  >
                    QPS · by status
                  </div>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "var(--as-space-6)",
                  marginBottom: "var(--as-space-3)",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: "var(--as-text-28)",
                    fontWeight: "var(--as-weight-medium)",
                  }}
                >
                  84
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: "var(--as-text-12)",
                      color: "var(--as-text-tertiary)",
                      marginLeft: "var(--as-space-2)",
                    }}
                  >
                    /s
                  </span>
                </span>
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: "var(--as-text-11)",
                    color: "var(--as-success)",
                  }}
                >
                  99.6% ok
                </span>
              </div>
              <MiniBars data={qpsSeries} w={260} h={36} />
            </div>

            {/* Error rate */}
            <div className="as-card" style={{ padding: "var(--as-space-6)" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: "var(--as-space-4)",
                  marginBottom: "var(--as-space-3)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-sans)",
                      fontSize: "var(--as-text-13)",
                      fontWeight: "var(--as-weight-semibold)",
                      color: "var(--as-text-primary)",
                    }}
                  >
                    Error rate
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: "var(--as-text-11)",
                      color: "var(--as-text-tertiary)",
                      marginTop: 2,
                    }}
                  >
                    last hour
                  </div>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "var(--as-space-6)",
                  marginBottom: "var(--as-space-3)",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: "var(--as-text-28)",
                    fontWeight: "var(--as-weight-medium)",
                  }}
                >
                  0.4
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: "var(--as-text-12)",
                      color: "var(--as-text-tertiary)",
                      marginLeft: "var(--as-space-2)",
                    }}
                  >
                    %
                  </span>
                </span>
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: "var(--as-text-11)",
                    color: "var(--as-warn)",
                  }}
                >
                  + 0.1pt
                </span>
              </div>
              <Sparkline data={errSeries} w={260} h={36} color="var(--as-warn)" />
            </div>

            {/* Saturation */}
            <div className="as-card" style={{ padding: "var(--as-space-6)" }}>
              <div style={{ marginBottom: "var(--as-space-4)" }}>
                <div
                  style={{
                    fontFamily: "var(--as-font-sans)",
                    fontSize: "var(--as-text-13)",
                    fontWeight: "var(--as-weight-semibold)",
                    color: "var(--as-text-primary)",
                  }}
                >
                  Saturation
                </div>
                <div
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: "var(--as-text-11)",
                    color: "var(--as-text-tertiary)",
                    marginTop: 2,
                  }}
                >
                  cpu · mem · buffer pool · disk
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--as-space-3)",
                }}
              >
                {saturationRows.map(([k, v, pct]) => (
                  <div
                    key={k}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "84px 1fr 44px",
                      alignItems: "center",
                      gap: "var(--as-space-3)",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-10)",
                        color: "var(--as-text-tertiary)",
                        letterSpacing: 0,
                      }}
                    >
                      {k}
                    </span>
                    <div
                      style={{
                        height: 4,
                        background: "var(--as-line-faint)",
                        borderRadius: 2,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background:
                            pct > 80
                              ? "var(--as-warn)"
                              : "var(--as-accent)",
                          transition: "width var(--as-dur-base) var(--as-ease-default)",
                        }}
                      />
                    </div>
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        textAlign: "right",
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* LL signals — the five KPIs an Astrolabe operator watches. */}
        <section>
          <div
            className="as-eyebrow"
            style={{ marginBottom: "var(--as-space-4)" }}
          >
            Astrolabe signals · what experienced operators watch
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: "var(--as-space-4)",
            }}
          >
            <KPI
              label="compaction queue"
              value="2"
              unit="files"
              delta="L1 → L2 · 80%"
              tone="neutral"
            />
            <KPI
              label="embed queue"
              value="0"
              unit="jobs"
              delta="caught up"
              tone="up"
            />
            <KPI
              label="WAL fsync · p99"
              value="3.2"
              unit="ms"
              delta="↓ 0.4 vs hour"
              tone="up"
            />
            <KPI
              label="memtables"
              value="3"
              unit="files · 41 MB"
              delta="next flush ~ 12 min"
              tone="neutral"
            />
            <KPI
              label="files / tier"
              value="L0:4 L1:8 L2:12"
              delta="warm: 86%"
              tone="neutral"
            />
          </div>
        </section>

        {/* Bottom row — recent slow queries + recent schema changes. */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: "var(--as-space-6)",
            flex: 1,
            minHeight: 0,
          }}
        >
          <div className="as-card" style={{ overflow: "hidden" }}>
            <div
              className="as-card-head"
              style={{
                alignItems: "center",
              }}
            >
              <div>
                <h3 className="as-card-title">Recent slow queries</h3>
                <div className="as-card-subtitle">
                  threshold 1s · click for plan
                </div>
              </div>
              <button className="as-btn as-btn--ghost as-btn--sm">
                All →
              </button>
            </div>
            <DataTable<SlowQuery>
              cols={[
                {
                  key: "when",
                  label: "When",
                  width: "92px",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        color: "var(--as-text-tertiary)",
                      }}
                    >
                      {r.when}
                    </span>
                  ),
                },
                {
                  key: "hash",
                  label: "Hash",
                  width: "100px",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        color: "var(--as-accent)",
                      }}
                    >
                      {r.hash}
                    </span>
                  ),
                },
                {
                  key: "duration",
                  label: "Duration",
                  width: "88px",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        color: "var(--as-warn)",
                      }}
                    >
                      {r.duration}
                    </span>
                  ),
                },
                {
                  key: "query",
                  label: "Query (truncated)",
                  width: "1fr",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        color: "var(--as-text-secondary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        display: "block",
                      }}
                    >
                      {r.query}
                    </span>
                  ),
                },
              ]}
              rows={slowQueries}
              dense
              rowKey={(r) => `${r.hash}-${r.when}`}
            />
          </div>

          <div className="as-card">
            <div className="as-card-head">
              <div>
                <h3 className="as-card-title">Recent schema changes</h3>
                <div className="as-card-subtitle">from cluster audit log</div>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
              }}
            >
              {schemaChanges.map(([t, by], i) => (
                <div
                  key={`${t}-${i}`}
                  style={{
                    padding: "var(--as-space-4) var(--as-space-7)",
                    borderBottom:
                      i < schemaChanges.length - 1
                        ? "1px solid var(--as-line-faint)"
                        : 0,
                    fontSize: "var(--as-text-12)",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      color: "var(--as-text-primary)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t}
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: "var(--as-text-10)",
                      color: "var(--as-text-tertiary)",
                      marginTop: "var(--as-space-1)",
                    }}
                  >
                    {by}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </ClusterShell>
  );
}
