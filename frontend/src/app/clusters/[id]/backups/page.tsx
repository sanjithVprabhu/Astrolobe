/**
 * W8.1 · Backups & PITR
 *
 * Two-column row on top — RPO / RTO objectives on the left with 30px
 * display values, and a 7-day WAL PITR window with daily-backup tick
 * marks and a brass scrubber on the right. Below sits the backup
 * history table for the last 30 days.
 *
 * Active sidebar id: "backups".
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, DataTable, Ico } from "@/components/atoms";

const PITR_TICK_POSITIONS: readonly number[] = [10, 24, 38, 52, 66, 80, 94];

const BACKUP_ROWS: ReadonlyArray<readonly [string, string, string, string, string, string, string]> = [
  ["02:00 PT (today)", "hot · incremental", "184 MB",  "managed s3 · pdx-1", "ok", "30d",  "✓ 14:08 today"],
  ["02:00 PT (-1d)",   "hot · incremental", "192 MB",  "managed s3 · pdx-1", "ok", "30d",  "✓ yesterday"],
  ["02:00 PT (-2d)",   "hot · full",        "1.42 GB", "managed s3 · pdx-1", "ok", "30d",  "✓ 2d ago"],
  ["02:00 PT (-7d)",   "hot · incremental", "168 MB",  "managed s3 · pdx-1", "ok", "30d",  "✓ 7d ago"],
  ["02:00 PT (-14d)",  "cold · full",       "1.38 GB", "managed s3 · pdx-1", "ok", "180d", "✓ 14d ago"],
  ["02:00 PT (-30d)",  "cold · full",       "1.21 GB", "managed s3 · pdx-1", "ok", "180d", "not yet"],
];

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

export default async function BackupsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;

  return (
    <ClusterShell active="backups" crumbs={["acme-prod", "Backups & PITR"]}>
      <PageHeader
        eyebrow="daily 02:00 PT · 30d retention · 7d WAL · managed bucket"
        title="Backups & PITR"
        sub="Physical backup with hot and cold modes. PITR window is the WAL retention you've configured."
        right={
          <>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="settings" size={13} /> Schedule
            </button>
            <button type="button" className="as-btn as-btn--primary as-btn--sm">
              Snapshot now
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
          gap: "var(--as-space-4)",
        }}
      >
        {/* Top row — RPO / RTO + PITR slider */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1.6fr",
            gap: "var(--as-space-4)",
          }}
        >
          {/* Recovery objectives */}
          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Recovery objectives</h3>
                <div className="as-card-subtitle">given current config</div>
              </div>
            </header>
            <div
              className="as-card-body"
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div>
                <div className="as-eyebrow">RPO · max data loss</div>
                <div
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: 30,
                    fontWeight: "var(--as-weight-medium)",
                    letterSpacing: "-0.012em",
                    lineHeight: 1.12,
                    color: "var(--as-text-primary)",
                    marginTop: 4,
                  }}
                >
                  up to 24h
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: 12,
                      color: "var(--as-text-tertiary)",
                      marginLeft: "var(--as-space-3)",
                    }}
                  >
                    absent a checkpoint
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: "var(--as-text-secondary)",
                    marginTop: 2,
                  }}
                >
                  Tighten by increasing backup frequency or enabling WAL streaming (v2).
                </div>
              </div>
              <div>
                <div className="as-eyebrow">RTO · target restore time</div>
                <div
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: 30,
                    fontWeight: "var(--as-weight-medium)",
                    letterSpacing: "-0.012em",
                    lineHeight: 1.12,
                    color: "var(--as-text-primary)",
                    marginTop: 4,
                  }}
                >
                  ~ 18 min
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: 12,
                      color: "var(--as-text-tertiary)",
                      marginLeft: "var(--as-space-3)",
                    }}
                  >
                    for 218 MB / 1.4 GB
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: "var(--as-text-secondary)",
                    marginTop: 2,
                  }}
                >
                  Restore as new cluster (default). In-place is faster but destructive.
                </div>
              </div>
            </div>
          </section>

          {/* PITR window */}
          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">PITR · 7-day WAL window</h3>
                <div className="as-card-subtitle">pick a target LSN or wall-clock</div>
              </div>
            </header>
            <div
              className="as-card-body"
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: "var(--as-font-mono)",
                  fontSize: 11,
                  color: "var(--as-text-tertiary)",
                }}
              >
                <span>2026-11-02 02:00</span>
                <span>now · 2026-11-09 14:22</span>
              </div>

              <div
                style={{
                  position: "relative",
                  height: 28,
                  background: "var(--as-line-faint)",
                  borderRadius: 4,
                }}
              >
                {PITR_TICK_POSITIONS.map((pct, i) => (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      left: `${pct}%`,
                      top: -3,
                      width: 2,
                      height: 34,
                      background: "var(--as-text-tertiary)",
                    }}
                  />
                ))}
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: 10,
                    height: 8,
                    background:
                      "color-mix(in srgb, var(--as-accent) 28%, transparent)",
                    borderRadius: 2,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: "62%",
                    top: -4,
                    width: 10,
                    height: 36,
                    border: "2px solid var(--as-accent)",
                    background: "var(--as-bg)",
                    borderRadius: 2,
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  gap: "var(--as-space-4)",
                  marginTop: 6,
                }}
              >
                <div>
                  <div className="as-eyebrow">selected target</div>
                  <div
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: 13,
                      color: "var(--as-text-primary)",
                      marginTop: 2,
                    }}
                  >
                    2026-11-07 18:42:11 PT · LSN 0x7F4B91A2
                  </div>
                </div>
                <button
                  type="button"
                  className="as-btn as-btn--secondary as-btn--sm"
                >
                  Restore to point …
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Backups history */}
        <section className="as-card" style={{ overflow: "hidden" }}>
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Backups · last 30 days</h3>
              <div className="as-card-subtitle">
                6 snapshots · 4.61 GB total · verified every 6h
              </div>
            </div>
          </header>
          <DataTable<{
            when: string;
            type: string;
            size: string;
            target: string;
            status: string;
            retention: string;
            verified: string;
          }>
            cols={[
              {
                key: "when",
                label: "When",
                width: "150px",
                render: (r) => <span style={monoSm}>{r.when}</span>,
              },
              {
                key: "type",
                label: "Type",
                width: "180px",
                render: (r) => (
                  <span
                    style={{
                      ...monoSm,
                      color: r.type.includes("full")
                        ? "var(--as-modal-vector)"
                        : "var(--as-text-secondary)",
                    }}
                  >
                    {r.type}
                  </span>
                ),
              },
              {
                key: "size",
                label: "Size",
                width: "100px",
                render: (r) => <span style={monoSm}>{r.size}</span>,
              },
              {
                key: "target",
                label: "Target",
                render: (r) => (
                  <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                    {r.target}
                  </span>
                ),
              },
              {
                key: "status",
                label: "Status",
                width: "100px",
                render: () => (
                  <span className="as-chip as-chip--success">
                    <span className="as-chip-dot" />
                    ok
                  </span>
                ),
              },
              {
                key: "retention",
                label: "Retention",
                width: "100px",
                render: (r) => <span style={monoSm}>{r.retention}</span>,
              },
              {
                key: "verified",
                label: "Verified",
                width: "150px",
                render: (r) => (
                  <span
                    style={{
                      ...monoSm,
                      color: r.verified.startsWith("✓")
                        ? "var(--as-success)"
                        : "var(--as-text-tertiary)",
                    }}
                  >
                    {r.verified}
                  </span>
                ),
              },
            ]}
            rows={BACKUP_ROWS.map((r) => ({
              when: r[0],
              type: r[1],
              size: r[2],
              target: r[3],
              status: r[4],
              retention: r[5],
              verified: r[6],
            }))}
            rowKey={(r) => `${r.when}-${r.type}`}
            caption="Backups · last 30 days"
          />
        </section>
      </div>
    </ClusterShell>
  );
}
