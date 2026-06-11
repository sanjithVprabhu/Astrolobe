/**
 * W8.6 · Audit log — cluster
 *
 * Filter chips (all / auth / DDL / grant / policy / model /
 * embed-api) above the append-only event table. Source text is
 * never logged — the audit trail isn't an exfiltration vector.
 *
 * Active sidebar id: "audit".
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, DataTable, Ico } from "@/components/atoms";
import { getClusterAuditEvents } from "@/lib/mock";

const AUDIT_FILTERS: ReadonlyArray<string> = [
  "all",
  "auth",
  "DDL",
  "grant",
  "policy",
  "model",
  "embed-api",
];

function resultColor(result: string): string {
  if (result.startsWith("fail")) return "var(--as-critical)";
  if (result.includes("queued")) return "var(--as-warn)";
  return "var(--as-success)";
}

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};
const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

export default async function ClusterAuditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  const events = getClusterAuditEvents();

  return (
    <ClusterShell active="audit" crumbs={["acme-prod", "Audit log"]}>
      <PageHeader
        eyebrow="append-only · v2 adds hash-chained tamper-evidence"
        title="Audit log · cluster"
        sub="Authentication, DDL, RBAC, RLS, model registry, embedding API. Source text is never logged — the audit trail isn't an exfiltration vector."
        right={
          <>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="ext" size={13} /> SIEM forwarding
            </button>
            <button type="button" className="as-btn as-btn--secondary as-btn--sm">
              <Ico name="download" size={13} /> Export
            </button>
          </>
        }
      />

      {/* Filter rail */}
      <div
        style={{
          display: "flex",
          gap: "var(--as-space-2)",
          padding: "10px 28px",
          borderBottom: "1px solid var(--as-line-faint)",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div
          className="as-input as-input--sm"
          style={{ width: 220 }}
        >
          <span style={{ color: "var(--as-text-tertiary)" }}>
            <Ico name="search" size={13} />
          </span>
          <input placeholder="actor · target · event…" readOnly />
        </div>
        {AUDIT_FILTERS.map((f, i) => (
          <span
            key={f}
            className={`as-chip ${i === 0 ? "as-chip--accent" : ""}`}
          >
            {f}
            {i === 0 ? " · 4,210" : ""}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        <span
          style={{
            ...monoSm,
            color: "var(--as-text-tertiary)",
            fontSize: 11,
          }}
        >
          retention 1 year · Enterprise
        </span>
      </div>

      <div style={{ flex: 1, overflow: "auto" }}>
        <DataTable<(typeof events)[number]>
          cols={[
            {
              key: "timestamp",
              label: "Timestamp",
              width: "100px",
              render: (r) => (
                <span
                  style={{
                    ...monoSm,
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  {r.timestamp}
                </span>
              ),
            },
            {
              key: "actor",
              label: "Actor",
              width: "150px",
              render: (r) => (
                <span
                  style={{
                    ...mono,
                    color: "var(--as-text-secondary)",
                  }}
                >
                  {r.actor}
                </span>
              ),
            },
            {
              key: "event",
              label: "Event",
              width: "minmax(180px, 1.4fr)",
              render: (r) => (
                <span
                  style={{
                    ...mono,
                    color: "var(--as-text-primary)",
                  }}
                >
                  {r.event}
                </span>
              ),
            },
            {
              key: "target",
              label: "Target",
              width: "minmax(160px, 1.2fr)",
              render: (r) => (
                <span
                  style={{
                    ...monoSm,
                    color: "var(--as-text-secondary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    display: "block",
                  }}
                >
                  {r.target}
                </span>
              ),
            },
            {
              key: "sourceIp",
              label: "Source IP",
              width: "120px",
              render: (r) => (
                <span
                  style={{
                    ...monoSm,
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  {r.sourceIp}
                </span>
              ),
            },
            {
              key: "result",
              label: "Result",
              width: "180px",
              render: (r) => (
                <span style={{ ...monoSm, color: resultColor(r.result) }}>
                  {r.result}
                </span>
              ),
            },
          ]}
          rows={events}
          rowKey={(r, i) => `${r.timestamp}-${r.actor}-${i}`}
          caption="Cluster audit events"
        />
      </div>
    </ClusterShell>
  );
}
