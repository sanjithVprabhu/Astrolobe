"use client";

/**
 * W9.3 · Schema migrations
 *
 * Editor card on top (mono draft migration with syntax-token spans,
 * preview + apply actions). Migration history table beneath — id,
 * applied, by, description, elapsed, rollback availability.
 *
 * Active sidebar id: "databases" (cluster scope).
 *
 * Client Component — the editor is a real `<textarea>` so the user
 * can edit the draft, and Apply / Cancel are interactive buttons
 * that update local state.
 */

import * as React from "react";
import { useState } from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { DataTable, Ico } from "@/components/atoms";

/* ---------------------------------------------------------------------
   Mock data
   ------------------------------------------------------------------- */

const DRAFT_SQL = `-- migration: rotate-tenant-policy
-- author: sasha · 2026-11-09
-- description: tighten sessions RLS to read app.current_tenant_id from JWT claim

DROP POLICY IF EXISTS tenant_isolation ON sessions;

CREATE POLICY tenant_isolation ON sessions
  FOR ALL
  TO PUBLIC EXCEPT ll_admin
  USING (tenant_id = current_setting('app.current_tenant_id'));

CREATE INDEX idx_sessions_tenant ON sessions (tenant_id);`;

type ChangeRow = readonly [op: "+" | "−", target: string, kind: string];

const PREVIEW: ReadonlyArray<ChangeRow> = [
  ["−", "policy: sessions.tenant_isolation",   "drop"],
  ["+", "policy: sessions.tenant_isolation",   "create (uses current_setting)"],
  ["+", "index:  sessions.idx_sessions_tenant","create · non-rewrite"],
];

type HistoryRow = readonly [
  id: string,
  when: string,
  by: string,
  desc: string,
  elapsed: string,
  rb: string,
];

const HISTORY: ReadonlyArray<HistoryRow> = [
  ["m_2026_11_09_a", "today 13:32",  "devon",  "CREATE POLICY tenant_isolation on sessions",   "0.4 s", "available"],
  ["m_2026_11_08_b", "yesterday",    "sasha",  "ALTER COLUMN body_embed ADD MIGRATION TO …",   "—",     "(in flight)"],
  ["m_2026_11_08_a", "yesterday",    "ravi",   "CREATE INDEX idx_documents_team",              "18 s",  "available"],
  ["m_2026_11_04",   "5d ago",       "sasha",  "ALTER TABLE users ADD ROW REF org_id → org",   "1.4 s", "available"],
  ["m_2026_10_28",   "12d ago",      "system", "CREATE TABLE audit_log_partition_2026_11",     "0.2 s", "available"],
  ["m_2026_10_22",   "18d ago",      "ravi",   "ALTER TABLE documents ADD COLUMN tenant_id",   "4.8 s", "not safe — drop column rewrites"],
];

/* ---------------------------------------------------------------------
   Style fragments
   ------------------------------------------------------------------- */

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};
const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
};

/* ---------------------------------------------------------------------
   Page
   ------------------------------------------------------------------- */

export default function SchemaMigrationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): React.ReactElement {
  const { id } = React.use(params);
  const clusterLabel = id || "acme-prod";

  const [draft, setDraft] = useState<string>(DRAFT_SQL);
  const [applied, setApplied] = useState<boolean>(false);

  function handleApply(): void {
    setApplied(true);
    // visual confirmation only — no real backend mutation
    window.setTimeout(() => setApplied(false), 1800);
  }

  function handleCancel(): void {
    setDraft(DRAFT_SQL);
  }

  return (
    <ClusterShell
      active="databases"
      crumbs={[clusterLabel, "orders-prod", "Migrations"]}
    >
      <div
        style={{
          flex: 1,
          padding: "var(--as-space-6) var(--as-space-7)",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-6)",
        }}
      >
        {/* ---------- Editor card ---------- */}
        <div className="as-card" style={{ overflow: "hidden" }}>
          <div className="as-card-head" style={{ alignItems: "center" }}>
            <div>
              <h3 className="as-card-title">
                Editor — draft migration: <span className="as-italic">rotate-tenant-policy</span>
              </h3>
              <div className="as-card-subtitle">
                linted · dry-run preview available
              </div>
            </div>
            <div style={{ display: "flex", gap: "var(--as-space-2)" }}>
              <button
                type="button"
                className="as-btn as-btn--ghost as-btn--sm"
                aria-label="Re-validate"
              >
                <Ico name="check" size={13} /> Re-validate
              </button>
              <button
                type="button"
                className="as-btn as-btn--ghost as-btn--sm"
                aria-label="Format SQL"
              >
                <Ico name="bolt" size={13} /> Format
              </button>
            </div>
          </div>

          <div className="as-card-body" style={{ display: "flex", flexDirection: "column", gap: "var(--as-space-4)" }}>
            {/* Code editor — always dark per design rule #4 */}
            <div
              className="as-block-code"
              style={{
                padding: "var(--as-space-4) var(--as-space-5)",
                fontSize: 12,
                lineHeight: "var(--as-leading-mono)",
              }}
            >
              <textarea
                aria-label="SQL migration draft"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                spellCheck={false}
                rows={Math.max(8, draft.split("\n").length + 1)}
                style={{
                  width: "100%",
                  resize: "vertical",
                  border: 0,
                  outline: 0,
                  background: "transparent",
                  color: "var(--as-text-primary)",
                  fontFamily: "var(--as-font-mono)",
                  fontSize: 12,
                  lineHeight: "var(--as-leading-mono)",
                  whiteSpace: "pre",
                  padding: 0,
                  margin: 0,
                  caretColor: "var(--as-accent)",
                }}
              />
            </div>

            {/* Preview — diff-style list of pending changes */}
            <div
              style={{
                border: "1px solid var(--as-line)",
                borderRadius: "var(--as-radius-md)",
                background: "var(--as-surface-2)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "var(--as-space-3) var(--as-space-5)",
                  borderBottom: "1px solid var(--as-line-faint)",
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--as-space-3)",
                }}
              >
                <span className="as-eyebrow" style={{ color: "var(--as-text-tertiary)" }}>
                  Preview · dry-run
                </span>
                <span style={{ flex: 1 }} />
                <span
                  style={{
                    ...monoSm,
                    color: "var(--as-text-secondary)",
                  }}
                >
                  1 policy replaced · 1 index created · estimated 22s · no table rewrite
                </span>
              </div>
              <div
                style={{
                  padding: "var(--as-space-4) var(--as-space-5)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--as-space-3)",
                }}
              >
                {PREVIEW.map(([op, target, kind], i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: "var(--as-space-4)",
                      fontFamily: "var(--as-font-mono)",
                      fontSize: 12,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 14,
                        textAlign: "center",
                        color: op === "+" ? "var(--as-success)" : "var(--as-critical)",
                        fontWeight: "var(--as-weight-semibold)",
                      }}
                    >
                      {op}
                    </span>
                    <span style={{ color: "var(--as-text-primary)" }}>{target}</span>
                    <span style={{ flex: 1 }} />
                    <span style={{ color: "var(--as-text-tertiary)" }}>{kind}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Apply actions */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-4)",
              }}
            >
              <span
                style={{
                  ...monoSm,
                  color: applied ? "var(--as-success)" : "var(--as-text-tertiary)",
                  fontVariantNumeric: "tabular-nums",
                }}
                aria-live="polite"
              >
                {applied
                  ? "applied · migration recorded in audit log"
                  : "ready · no destructive ops detected"}
              </span>
              <span style={{ flex: 1 }} />
              <button
                type="button"
                className="as-btn as-btn--ghost as-btn--sm"
                onClick={handleCancel}
              >
                Cancel
              </button>
              <button
                type="button"
                className="as-btn as-btn--secondary as-btn--sm"
              >
                Save draft
              </button>
              <button
                type="button"
                className="as-btn as-btn--primary as-btn--sm"
                onClick={handleApply}
              >
                Apply migration
              </button>
            </div>
          </div>
        </div>

        {/* ---------- History card ---------- */}
        <div className="as-card" style={{ overflow: "hidden" }}>
          <div className="as-card-head" style={{ alignItems: "center" }}>
            <div>
              <h3 className="as-card-title">History · last 30 days</h3>
              <div className="as-card-subtitle">
                append-only · 6 migrations · 1 in flight
              </div>
            </div>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="history" size={13} /> All time
            </button>
          </div>
          <DataTable<HistoryRow>
            cols={[
              {
                key: "id",
                label: "id",
                width: "160px",
                render: (r) => (
                  <span style={{ ...monoSm, color: "var(--as-accent)" }}>
                    {r[0]}
                  </span>
                ),
              },
              {
                key: "when",
                label: "Applied",
                width: "120px",
                render: (r) => (
                  <span style={{ ...monoSm, color: "var(--as-text-tertiary)" }}>
                    {r[1]}
                  </span>
                ),
              },
              {
                key: "by",
                label: "By",
                width: "100px",
                render: (r) => (
                  <span style={{ fontSize: 12, color: "var(--as-text-primary)" }}>
                    {r[2]}
                  </span>
                ),
              },
              {
                key: "desc",
                label: "Description",
                width: "minmax(220px, 1fr)",
                render: (r) => (
                  <span
                    style={{
                      ...monoSm,
                      color: "var(--as-text-primary)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      display: "block",
                      maxWidth: 380,
                    }}
                  >
                    {r[3]}
                  </span>
                ),
              },
              {
                key: "elapsed",
                label: "Elapsed",
                width: "80px",
                render: (r) => (
                  <span style={{ ...monoSm, color: "var(--as-text-primary)" }}>
                    {r[4]}
                  </span>
                ),
              },
              {
                key: "rb",
                label: "Rollback",
                width: "minmax(180px, 1.4fr)",
                render: (r) => {
                  const v = r[5];
                  const color = v.startsWith("available")
                    ? "var(--as-success)"
                    : v.includes("not safe")
                      ? "var(--as-warn)"
                      : "var(--as-text-tertiary)";
                  return (
                    <span style={{ ...monoSm, color }}>{v}</span>
                  );
                },
              },
            ]}
            rows={HISTORY}
            rowKey={(r) => r[0]}
          />
        </div>
      </div>
    </ClusterShell>
  );
}
