/**
 * 16 · Audit log
 *
 * Org-scope view of the audit trail. Every control-plane action
 * across every tenant under this org lands here. The 4,210 events
 * figure is the org-aggregate count for the period.
 *
 * Layout: filter chips (all / members / tokens / clusters / billing /
 * config) on top, an event table beneath. Each event shows the
 * actor (or "system"), the action in HTTP method + path form, the
 * target resource, the response status, and the LSN at the time.
 *
 * The audit log never logs request bodies — only method, path, and
 * response status. The trail is the CISO's artifact, not an
 * exfiltration vector.
 */

import { OrgShell } from "@/components/shells/OrgShell";
import { DataTable, Ico, PageHeader } from "@/components/atoms";
import { getAudit } from "@/lib/mock";

const FILTERS: ReadonlyArray<string> = [
  "all",
  "members",
  "tokens",
  "clusters",
  "billing",
  "config",
];

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};
const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

function statusColor(status: number): string {
  if (status >= 500) return "var(--as-critical)";
  if (status >= 400) return "var(--as-warn)";
  if (status >= 300) return "var(--as-text-secondary)";
  return "var(--as-success)";
}

function methodColor(method: string): string {
  if (method === "GET") return "var(--as-modal-relational)";
  if (method === "POST") return "var(--as-accent)";
  if (method === "PATCH") return "var(--as-modal-vector)";
  if (method === "DELETE") return "var(--as-critical)";
  return "var(--as-text-secondary)";
}

function formatTs(tsMs: number): string {
  const d = new Date(tsMs);
  return d.toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

export default function AuditPage() {
  const events = getAudit();

  return (
    <OrgShell active="audit" crumbs={["acme", "Audit log"]}>
      <PageHeader
        eyebrow="4,210 events · retention 1 year · Enterprise"
        title="Audit log"
        sub="Every control-plane action across every tenant under acme. Request bodies are never logged — the trail is the CISO's artifact, not an exfiltration vector."
        right={
          <>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="ext" size={13} /> SIEM forwarding
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              <Ico name="download" size={13} /> Export
            </button>
          </>
        }
      />

      <div
        style={{
          flex: 1,
          padding: "10px 28px",
          borderBottom: "1px solid var(--as-line-faint)",
          display: "flex",
          gap: 6,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div className="as-input as-input--sm" style={{ width: 240 }}>
          <span style={{ color: "var(--as-text-tertiary)" }}>
            <Ico name="search" size={13} />
          </span>
          <input placeholder="actor · path · target…" readOnly />
        </div>
        {FILTERS.map((f, i) => (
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
          }}
        >
          retention 1 year · upgradeable to 7yr
        </span>
      </div>

      <div style={{ flex: 1, overflow: "auto" }}>
        <DataTable<(typeof events)[number]>
          cols={[
            {
              key: "ts_ms",
              label: "When",
              width: "190px",
              render: (r) => (
                <span
                  style={{
                    ...monoSm,
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  {formatTs(r.ts_ms)}
                </span>
              ),
            },
            {
              key: "plane",
              label: "Plane",
              width: "90px",
              render: (r) => (
                <span
                  className={`as-chip ${r.plane === "control" ? "as-chip--accent" : ""}`}
                  style={{ fontSize: 10 }}
                >
                  {r.plane}
                </span>
              ),
            },
            {
              key: "tenant",
              label: "Tenant",
              width: "minmax(140px, 1fr)",
              render: (r) => (
                <span
                  style={{
                    ...mono,
                    color: r.tenant
                      ? "var(--as-text-primary)"
                      : "var(--as-text-tertiary)",
                  }}
                >
                  {r.tenant ?? "—"}
                </span>
              ),
            },
            {
              key: "actor",
              label: "Actor",
              width: "minmax(160px, 1.2fr)",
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
              key: "method",
              label: "Method",
              width: "70px",
              render: (r) => (
                <span
                  style={{
                    ...monoSm,
                    color: methodColor(r.method),
                    fontWeight: "var(--as-weight-semibold)",
                  }}
                >
                  {r.method}
                </span>
              ),
            },
            {
              key: "path",
              label: "Path",
              width: "minmax(280px, 2.4fr)",
              render: (r) => (
                <span
                  style={{
                    ...monoSm,
                    color: "var(--as-text-primary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    display: "block",
                  }}
                >
                  {r.path}
                </span>
              ),
            },
            {
              key: "status",
              label: "Status",
              width: "80px",
              align: "right",
              render: (r) => (
                <span
                  style={{
                    ...monoSm,
                    color: statusColor(r.status),
                    fontWeight: "var(--as-weight-semibold)",
                  }}
                >
                  {r.status}
                </span>
              ),
            },
          ]}
          rows={events}
          rowKey={(r, i) => `${r.ts_ms}-${r.actor}-${i}`}
          caption="Org audit log"
        />
      </div>
    </OrgShell>
  );
}
