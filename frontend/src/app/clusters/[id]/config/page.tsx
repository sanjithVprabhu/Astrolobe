/**
 * W8.9 · Configuration editor
 *
 * Filter rail with 6 category chips + a "1 restart-required pending"
 * warn chip on the right. Below sits a settings table — name,
 * effective value, *provenance* (runtime SET / per-user override /
 * ll.conf / env var / compiled default), default, restart?, status.
 *
 * Active sidebar id: "config".
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, DataTable, Ico } from "@/components/atoms";
import { CONFIG_PARAMS, CONFIG_CATEGORIES } from "@/lib/mock";

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};
const monoLg: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 12,
};

export default async function ConfigPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;

  const restartPending = CONFIG_PARAMS.filter((p) => p.restartRequired).length;

  return (
    <ClusterShell active="config" crumbs={["acme-prod", "Configuration"]}>
      <PageHeader
        eyebrow="ll.conf · validated · provenance tracked"
        title="Configuration"
        sub="Edit settings with full provenance — runtime SET, per-user override, ll.conf, env var, compiled default. Most settings apply without restart."
        right={
          <>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="download" size={13} /> Export ll.conf
            </button>
            <button type="button" className="as-btn as-btn--secondary as-btn--sm">
              Validate
            </button>
            <button type="button" className="as-btn as-btn--primary as-btn--sm">
              Apply changes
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
          style={{ width: 260 }}
        >
          <span style={{ color: "var(--as-text-tertiary)" }}>
            <Ico name="search" size={13} />
          </span>
          <input placeholder="filter settings…" readOnly />
        </div>
        <span className="as-chip as-chip--accent">all · 142</span>
        {CONFIG_CATEGORIES.map((c) => (
          <span key={c.category} className="as-chip">
            {c.label}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        <span className="as-chip as-chip--warn">
          {restartPending} restart-required pending
        </span>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "0 28px" }}>
        <DataTable<(typeof CONFIG_PARAMS)[number]>
          cols={[
            {
              key: "setting",
              label: "Setting",
              width: "minmax(220px, 1.4fr)",
              render: (r) => (
                <span
                  style={{
                    ...monoLg,
                    color: "var(--as-text-primary)",
                  }}
                >
                  {r.setting}
                </span>
              ),
            },
            {
              key: "effective",
              label: "Effective",
              width: "150px",
              render: (r) => (
                <span
                  style={{
                    ...monoLg,
                    color: "var(--as-text-primary)",
                  }}
                >
                  {r.effective}
                </span>
              ),
            },
            {
              key: "provenance",
              label: "Provenance",
              width: "minmax(180px, 1.2fr)",
              render: (r) => (
                <span
                  style={{
                    ...mono,
                    color: "var(--as-text-secondary)",
                  }}
                >
                  {r.provenance}
                </span>
              ),
            },
            {
              key: "defaultValue",
              label: "Default",
              width: "130px",
              render: (r) => (
                <span
                  style={{
                    ...mono,
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  {r.defaultValue}
                </span>
              ),
            },
            {
              key: "restartRequired",
              label: "Restart?",
              width: "100px",
              render: (r) => (
                <span
                  style={{
                    ...mono,
                    color: r.restartRequired
                      ? "var(--as-warn)"
                      : "var(--as-text-tertiary)",
                  }}
                >
                  {r.restartRequired ? "yes" : "no"}
                </span>
              ),
            },
            {
              key: "status",
              label: "Status",
              width: "minmax(160px, 1fr)",
              render: (r) => (
                <span
                  style={{
                    ...mono,
                    color: r.status.includes("queued")
                      ? "var(--as-warn)"
                      : "var(--as-text-tertiary)",
                  }}
                >
                  {r.status}
                </span>
              ),
            },
          ]}
          rows={CONFIG_PARAMS}
          rowKey={(r) => r.setting}
          caption="Configuration parameters"
        />
      </div>
    </ClusterShell>
  );
}
