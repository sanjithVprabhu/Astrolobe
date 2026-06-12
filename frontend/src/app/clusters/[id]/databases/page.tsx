/**
 * W5 · Databases — cluster-scope list of every database on the
 * cluster (the cluster runs as a single-process engine that
 * hosts one or more named databases, each with its own tables,
 * RLS, and grants).
 *
 * Top: a summary strip with 4 KPIs (databases, tables, files,
 * on disk). Below: a `DataTable` of every database — name,
 * tables, rows, files, on-disk size, last activity, "open" →
 * links to the schema designer.
 *
 * The "Open →" affordance is the one place where the cluster
 * context is *meant* to be carried forward — clicking it should
 * drop you into the schema designer for that database, which
 * is implemented at `/clusters/[id]/schema-designer`. We use a
 * Link for the affordance so the URL stays shareable.
 */

import Link from "next/link";
import { DataTable, Ico, KPI, PageHeader } from "@/components/atoms";

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

const DATABASES: ReadonlyArray<{
  readonly name: string;
  readonly tables: number;
  readonly rows: string;
  readonly files: number;
  readonly onDisk: string;
  readonly lastActivity: string;
  readonly state: "running" | "importing" | "archived";
}> = [
  {
    name: "orders-prod",
    tables: 8,
    rows: "8,420",
    files: 24,
    onDisk: "218 MB",
    lastActivity: "4s ago",
    state: "running",
  },
  {
    name: "sessions",
    tables: 3,
    rows: "1.2M",
    files: 12,
    onDisk: "84 MB",
    lastActivity: "12s ago",
    state: "running",
  },
  {
    name: "audit_log",
    tables: 12,
    rows: "412k partitions",
    files: 142,
    onDisk: "412 MB",
    lastActivity: "2s ago",
    state: "running",
  },
  {
    name: "embeddings_v2",
    tables: 4,
    rows: "182k",
    files: 18,
    onDisk: "180 MB",
    lastActivity: "31m ago",
    state: "running",
  },
  {
    name: "tickets-archive",
    tables: 5,
    rows: "2.4M",
    files: 28,
    onDisk: "320 MB",
    lastActivity: "12d ago",
    state: "archived",
  },
  {
    name: "staging-load-test",
    tables: 6,
    rows: "8M",
    files: 48,
    onDisk: "1.1 GB",
    lastActivity: "importing…",
    state: "importing",
  },
];

function stateChip(state: (typeof DATABASES)[number]["state"]): React.ReactNode {
  if (state === "running") {
    return (
      <span className="as-chip as-chip--success">
        <span className="as-chip-dot" />
        running
      </span>
    );
  }
  if (state === "importing") {
    return (
      <span className="as-chip as-chip--warn">
        <span className="as-chip-dot" />
        importing
      </span>
    );
  }
  return <span className="as-chip">archived</span>;
}

export default async function DatabasesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  const { id } = await params;
  const clusterId = id || "acme-prod";

  const totalTables = DATABASES.reduce((acc, d) => acc + d.tables, 0);
  const totalFiles = DATABASES.reduce((acc, d) => acc + d.files, 0);
  // Naive on-disk total — units vary so just sum the MB terms.
  const totalOnDiskMb = DATABASES.reduce((acc, d) => {
    const m = /(\d+(?:\.\d+)?)\s*([KMG]B)/i.exec(d.onDisk);
    if (!m) return acc;
    const n = Number(m[1]);
    const unit = (m[2] ?? "MB").toUpperCase();
    const factor = unit === "GB" ? 1024 : unit === "KB" ? 1 / 1024 : 1;
    return acc + n * factor;
  }, 0);

  return (
    <>
      <PageHeader
        eyebrow={`${DATABASES.length} databases · ${totalTables} tables · ${totalFiles} files`}
        title="Databases"
        sub="One cluster, many databases. Each database is a self-contained namespace with its own tables, RLS, and grants. Files are shared across databases at the storage layer."
        right={
          <>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="download" size={13} /> Snapshot all
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              <Ico name="plus" size={13} /> New database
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
          minHeight: 0,
        }}
      >
        {/* KPI strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 12,
          }}
        >
          <KPI
            label="Databases"
            value={String(DATABASES.length)}
            delta={`${totalTables} tables`}
            tone="neutral"
          />
          <KPI
            label="Files · all DBs"
            value={String(totalFiles)}
            delta="L0 · L1 · L2 mixed"
            tone="neutral"
          />
          <KPI
            label="On disk"
            value={totalOnDiskMb.toFixed(0)}
            unit="MB"
            delta="+ 1.2 MB / 24h"
            tone="up"
          />
          <KPI
            label="QPS · total"
            value="96"
            unit="/s"
            delta="↑ 4% vs 24h"
            tone="up"
          />
        </div>

        {/* Table */}
        <section className="as-card" style={{ overflow: "hidden" }}>
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Databases</h3>
              <div className="as-card-subtitle">
                click "Open" to drop into the schema designer for a database
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-2)",
              }}
            >
              <span className="as-chip as-chip--accent">
                all · {DATABASES.length}
              </span>
              <span className="as-chip">
                running · {DATABASES.filter((d) => d.state === "running").length}
              </span>
              <span className="as-chip">
                archived · {DATABASES.filter((d) => d.state === "archived").length}
              </span>
            </div>
          </header>
          <div style={{ padding: "0 0 4px" }}>
            <DataTable<(typeof DATABASES)[number]>
              cols={[
                {
                  key: "name",
                  label: "Database",
                  width: "minmax(160px, 1.4fr)",
                  render: (r) => (
                    <span
                      style={{
                        ...mono,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {r.name}
                    </span>
                  ),
                },
                {
                  key: "tables",
                  label: "Tables",
                  width: "80px",
                  align: "right",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                      {r.tables}
                    </span>
                  ),
                },
                {
                  key: "rows",
                  label: "Rows",
                  width: "minmax(120px, 1fr)",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.rows}
                    </span>
                  ),
                },
                {
                  key: "files",
                  label: "Files",
                  width: "70px",
                  align: "right",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
                      {r.files}
                    </span>
                  ),
                },
                {
                  key: "onDisk",
                  label: "On disk",
                  width: "100px",
                  align: "right",
                  render: (r) => (
                    <span style={{ ...mono, color: "var(--as-text-primary)" }}>
                      {r.onDisk}
                    </span>
                  ),
                },
                {
                  key: "lastActivity",
                  label: "Last activity",
                  width: "140px",
                  render: (r) => (
                    <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                      {r.lastActivity}
                    </span>
                  ),
                },
                {
                  key: "state",
                  label: "State",
                  width: "120px",
                  render: (r) => stateChip(r.state),
                },
                {
                  key: "open",
                  label: "",
                  width: "90px",
                  align: "right",
                  render: (r) => (
                    <Link
                      href={`/clusters/${clusterId}/schema-designer?db=${encodeURIComponent(r.name)}`}
                      className="as-btn as-btn--ghost as-btn--sm"
                      style={{ textDecoration: "none" }}
                    >
                      Open <Ico name="arrow_r" size={12} />
                    </Link>
                  ),
                },
              ]}
              rows={DATABASES}
              rowKey={(r) => r.name}
            />
          </div>
        </section>
      </div>
    </>
  );
}
