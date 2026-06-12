/**
 * Maintenance windows & tasks
 *
 * Cluster-scope maintenance: scheduled windows (when force-compact,
 * vacuum, or reindex are allowed to run), a list of upcoming tasks,
 * and the history of completed maintenance. The "Quiet hours" and
 * "Auto-apply window" controls let an operator set the policy the
 * cluster will use to self-apply routine changes (like minor
 * upgrades) without paging anyone.
 *
 * Layout: 3 columns on top (next window · quiet hours · pending
 * tasks), then a maintenance history table beneath.
 */

import { DataTable, Ico, PageHeader } from "@/components/atoms";

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};
const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

const PENDING: ReadonlyArray<{
  readonly id: string;
  readonly kind: string;
  readonly target: string;
  readonly scheduled: string;
  readonly est: string;
}> = [
  {
    id: "t_4821",
    kind: "minor upgrade",
    target: "v1.0.0 → v1.0.1",
    scheduled: "tonight 02:00 PT",
    est: "8 min",
  },
  {
    id: "t_4822",
    kind: "vacuum",
    target: "all tables",
    scheduled: "Sunday 03:00 PT",
    est: "12 min",
  },
  {
    id: "t_4823",
    kind: "compaction",
    target: "documents L1 → L2",
    scheduled: "now",
    est: "in progress",
  },
  {
    id: "t_4824",
    kind: "schema reindex",
    target: "idx_documents_team",
    scheduled: "next quiet window",
    est: "18 s",
  },
];

const HISTORY: ReadonlyArray<{
  readonly id: string;
  readonly kind: string;
  readonly target: string;
  readonly when: string;
  readonly took: string;
  readonly result: "ok" | "aborted" | "failed";
  readonly by: string;
}> = [
  {
    id: "t_4810",
    kind: "minor upgrade",
    target: "v0.9.4 → v1.0.0",
    when: "today 14:18",
    took: "4m 12s",
    result: "ok",
    by: "auto · quiet window",
  },
  {
    id: "t_4801",
    kind: "compaction",
    target: "audit_log L2 → L3",
    when: "today 02:00",
    took: "12m 04s",
    result: "ok",
    by: "auto · daily",
  },
  {
    id: "t_4798",
    kind: "vacuum",
    target: "all tables",
    when: "Sun 03:00",
    took: "11m 22s",
    result: "ok",
    by: "auto · weekly",
  },
  {
    id: "t_4790",
    kind: "force checkpoint",
    target: "global",
    when: "Sat 22:14",
    took: "0.4s",
    result: "ok",
    by: "ravi",
  },
  {
    id: "t_4785",
    kind: "reindex",
    target: "idx_documents_team",
    when: "Fri 02:00",
    took: "18s",
    result: "ok",
    by: "auto · weekly",
  },
  {
    id: "t_4771",
    kind: "minor upgrade",
    target: "v0.9.3 → v0.9.4",
    when: "Tue 02:00",
    took: "5m 41s",
    result: "ok",
    by: "auto · quiet window",
  },
  {
    id: "t_4760",
    kind: "force rewrite (GDPR)",
    target: "users · 12 rows",
    when: "last Mon 14:00",
    took: "1m 22s",
    result: "aborted",
    by: "sasha",
  },
];

const monoXs: React.CSSProperties = {
  ...mono,
  fontSize: 10.5,
  color: "var(--as-text-tertiary)",
};

function resultChip(r: (typeof HISTORY)[number]["result"]): React.ReactNode {
  if (r === "ok")
    return (
      <span className="as-chip as-chip--success">
        <span className="as-chip-dot" />
        ok
      </span>
    );
  if (r === "aborted")
    return (
      <span className="as-chip as-chip--warn">
        <span className="as-chip-dot" />
        aborted
      </span>
    );
  return (
    <span className="as-chip as-chip--critical">
      <span className="as-chip-dot" />
      failed
    </span>
  );
}

export default async function MaintenancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  return (
    <>
      <PageHeader
        eyebrow="quiet hours · auto-apply window · task queue"
        title="Maintenance"
        sub="Routine work the cluster will do for you — and the windows in which it's allowed to do it. Destructive actions still need a human."
        right={
          <>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="clock" size={13} /> Quiet hours
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              <Ico name="plus" size={13} /> Schedule task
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
        {/* Top row — 3 cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1.4fr",
            gap: 16,
          }}
        >
          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Next window</h3>
                <div className="as-card-subtitle">
                  when routine tasks are allowed to run
                </div>
              </div>
            </header>
            <div className="as-card-body">
              <div
                style={{
                  fontFamily: "var(--as-font-display)",
                  fontSize: 28,
                  fontWeight: "var(--as-weight-medium)",
                  color: "var(--as-text-primary)",
                  letterSpacing: "-0.014em",
                }}
              >
                Today 02:00 PT
              </div>
              <div
                style={{
                  ...monoSm,
                  color: "var(--as-text-tertiary)",
                  marginTop: 4,
                }}
              >
                in 11h 38m · lasts 4h
              </div>
              <div
                style={{
                  marginTop: 12,
                  padding: "10px 12px",
                  border: "1px solid var(--as-line-faint)",
                  borderRadius: "var(--as-radius-sm)",
                  background: "var(--as-surface-2)",
                  fontSize: 11.5,
                  color: "var(--as-text-secondary)",
                  lineHeight: 1.55,
                }}
              >
                3 tasks scheduled · 1 in progress · 1 requires sign-off
              </div>
            </div>
          </section>

          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Quiet hours</h3>
                <div className="as-card-subtitle">
                  when SEV-2+ alerts are muted
                </div>
              </div>
            </header>
            <div className="as-card-body">
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    ...mono,
                    fontSize: 14,
                    color: "var(--as-text-primary)",
                  }}
                >
                  22:00 → 06:00 PT
                </span>
                <span className="as-chip as-chip--success">enabled</span>
              </div>
              <div
                style={{
                  ...monoXs,
                  marginTop: 8,
                }}
              >
                SEV-1 always pages · SEV-2/3/4 held for the morning digest
              </div>
              <button
                className="as-btn as-btn--ghost as-btn--sm"
                style={{ marginTop: 12 }}
              >
                Edit window
              </button>
            </div>
          </section>

          <section className="as-card">
            <header className="as-card-head">
              <div>
                <h3 className="as-card-title">Auto-apply window</h3>
                <div className="as-card-subtitle">
                  routine changes that don't need a human
                </div>
              </div>
            </header>
            <div className="as-card-body">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "auto auto auto",
                  gap: 10,
                }}
              >
                <Toggle label="Minor upgrades" enabled />
                <Toggle label="Index defrag" enabled />
                <Toggle label="Schema reindex" enabled />
                <Toggle label="Vacuum" enabled />
                <Toggle label="Major upgrades" enabled={false} />
                <Toggle label="Plan flips" enabled={false} />
              </div>
              <div
                style={{
                  ...monoXs,
                  marginTop: 12,
                }}
              >
                All auto-apply actions land in the audit log with{" "}
                <span style={{ color: "var(--as-text-secondary)" }}>
                  by=auto · quiet window
                </span>
                .
              </div>
            </div>
          </section>
        </div>

        {/* Pending tasks */}
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Pending &amp; in-flight</h3>
              <div className="as-card-subtitle">
                waiting for the next window or operator sign-off
              </div>
            </div>
          </header>
          <div style={{ padding: "0 0 4px" }}>
            <DataTable
              cols={[
                {
                  key: "id",
                  label: "id",
                  width: "100px",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-accent)" }}>
                      {r.id}
                    </span>
                  ),
                },
                {
                  key: "kind",
                  label: "Kind",
                  width: "minmax(140px, 1.4fr)",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                      {r.kind}
                    </span>
                  ),
                },
                {
                  key: "target",
                  label: "Target",
                  width: "minmax(180px, 1.6fr)",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.target}
                    </span>
                  ),
                },
                {
                  key: "scheduled",
                  label: "Scheduled",
                  width: "minmax(160px, 1.2fr)",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                      {r.scheduled}
                    </span>
                  ),
                },
                {
                  key: "est",
                  label: "Est",
                  width: "minmax(110px, 1fr)",
                  render: (r) => (
                    <span
                      style={{
                        ...monoSm,
                        color:
                          r.est === "in progress"
                            ? "var(--as-warn)"
                            : "var(--as-text-tertiary)",
                      }}
                    >
                      {r.est}
                    </span>
                  ),
                },
              ]}
              rows={PENDING}
              rowKey={(r) => r.id}
            />
          </div>
        </section>

        {/* History */}
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">History · last 7 days</h3>
              <div className="as-card-subtitle">
                7 maintenance events · 6 ok · 1 aborted (human)
              </div>
            </div>
          </header>
          <div style={{ padding: "0 0 4px" }}>
            <DataTable
              cols={[
                {
                  key: "id",
                  label: "id",
                  width: "100px",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-accent)" }}>
                      {r.id}
                    </span>
                  ),
                },
                {
                  key: "kind",
                  label: "Kind",
                  width: "minmax(160px, 1.4fr)",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                      {r.kind}
                    </span>
                  ),
                },
                {
                  key: "target",
                  label: "Target",
                  width: "minmax(180px, 1.6fr)",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.target}
                    </span>
                  ),
                },
                {
                  key: "when",
                  label: "When",
                  width: "minmax(140px, 1.2fr)",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                      {r.when}
                    </span>
                  ),
                },
                {
                  key: "took",
                  label: "Took",
                  width: "90px",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                      {r.took}
                    </span>
                  ),
                },
                {
                  key: "by",
                  label: "By",
                  width: "minmax(160px, 1.2fr)",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-text-secondary)" }}>
                      {r.by}
                    </span>
                  ),
                },
                {
                  key: "result",
                  label: "Result",
                  width: "110px",
                  render: (r) => resultChip(r.result),
                },
              ]}
              rows={HISTORY}
              rowKey={(r) => r.id}
            />
          </div>
        </section>
      </div>
    </>
  );
}

function Toggle({
  label,
  enabled,
}: {
  label: string;
  enabled: boolean;
}): React.ReactElement {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "5px 8px",
        border: "1px solid var(--as-line-faint)",
        borderRadius: "var(--as-radius-sm)",
        background: enabled ? "var(--as-surface-1)" : "transparent",
        opacity: enabled ? 1 : 0.7,
      }}
    >
      <span
        aria-hidden
        style={{
          width: 22,
          height: 12,
          borderRadius: 6,
          background: enabled ? "var(--as-accent)" : "var(--as-line-faint)",
          position: "relative",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 1,
            left: enabled ? 11 : 1,
            width: 10,
            height: 10,
            borderRadius: 5,
            background: "var(--as-bg)",
            transition: "left var(--as-dur-quick) var(--as-ease-default)",
          }}
        />
      </span>
      <span
        style={{
          ...monoSm,
          color: enabled ? "var(--as-text-primary)" : "var(--as-text-tertiary)",
        }}
      >
        {label}
      </span>
    </div>
  );
}
