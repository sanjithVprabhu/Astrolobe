/**
 * W6.2 · Query Workbench
 *
 * The daily write-query surface. Three regions:
 *   1. Left rail — a schema browser (filter input + accordion of tables,
 *      with modality chips per column).
 *   2. Center top — a multi-tab query editor (textarea v1, CodeMirror v6
 *      in a future upgrade) with the brass Run button + EXPLAIN ANALYZE.
 *   3. Center bottom — the results region with Tabs for Table / JSON /
 *      Chart / Plan / Telemetry / History.
 *
 * Server Component — no client state, no fetch. Mock data per W6.2.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { DataTable, Tabs, type TabItem } from "@/components/atoms";

/* ---------------------------------------------------------------------
   Mock data — the schema and one canned result set
   ------------------------------------------------------------------- */

type Modality = "rel" | "vec" | "txt" | "gph";

type Column = {
  name: string;
  modality: Modality;
  hint: string;
};

type Table = {
  name: string;
  open: boolean;
  columns: ReadonlyArray<Column>;
};

const schema: ReadonlyArray<Table> = [
  {
    name: "documents",
    open: true,
    columns: [
      { name: "id", modality: "rel", hint: "uuid · PK" },
      { name: "title", modality: "txt", hint: "text · FST" },
      { name: "body", modality: "txt", hint: "text · EMBED FROM" },
      { name: "embedding", modality: "vec", hint: "vector(1536) · HNSW" },
      { name: "author_node", modality: "gph", hint: "ROW REF users" },
      { name: "created_at", modality: "rel", hint: "timestamptz" },
    ],
  },
  { name: "users", open: false, columns: [] },
  { name: "sessions", open: false, columns: [] },
  { name: "audit_log", open: false, columns: [] },
  { name: "_system.files", open: false, columns: [] },
];

type ResultRow = {
  id: string;
  title: string;
  dist: string;
  fts: string;
  team: string;
};

const results: ReadonlyArray<ResultRow> = [
  { id: "doc_8420", title: "Q4 close — exposure netting note", dist: "0.182", fts: "0.86", team: "Finance" },
  { id: "doc_8419", title: "Counterparty risk approval memo", dist: "0.214", fts: "0.71", team: "Finance" },
  { id: "doc_8414", title: "FX hedge restructuring brief", dist: "0.221", fts: "0.68", team: "Finance" },
  { id: "doc_8389", title: "Daily exposure rollup · oct", dist: "0.234", fts: "0.81", team: "Finance" },
  { id: "doc_8377", title: "Netting set boundaries Q3", dist: "0.241", fts: "0.58", team: "Finance" },
  { id: "doc_8331", title: "Margin posting forecast Nov", dist: "0.262", fts: "0.42", team: "Finance" },
  { id: "doc_8294", title: "Counterparty credit ladder", dist: "0.273", fts: "0.31", team: "Finance" },
  { id: "doc_8255", title: "Quarterly stress-test commentary", dist: "0.288", fts: "0.39", team: "Finance" },
];

const tabs: ReadonlyArray<TabItem> = [
  { id: "table", label: "Table", count: "10 rows" },
  { id: "json", label: "JSON" },
  { id: "chart", label: "Chart" },
  { id: "plan", label: "Plan" },
  { id: "telemetry", label: "Telemetry" },
  { id: "history", label: "History", count: "100" },
];

/* ---------------------------------------------------------------------
   Page
   ------------------------------------------------------------------- */

const CANNED_QUERY = `-- finance — last 30 days · top-10 docs semantically near "exposure netting"
-- with full-text rank + graph filter (only docs authored by Finance team)

-- snapshot 0x7F4B91 · txn read-only

SELECT d.id,
       d.title,
       d.body <-> EMBED('exposure netting', 'oai/text-3-large@v1') AS dist,
       ts_rank(d.body, 'exposure netting')              AS fts,
       a.team                                              AS author_team
FROM   documents d
JOIN   PATH (d -[author]-> a) ON a.id = d.author_node
WHERE  d.created_at > now() - interval '30 days'
  AND  a.team = 'Finance'
ORDER BY dist ASC
LIMIT  10;`;

export default async function WorkbenchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const clusterLabel = id || "acme-prod";

  return (
    <ClusterShell
      active="workbench"
      crumbs={[clusterLabel, "Workbench", "untitled"]}
      snapshot="0x7F4B91"
      live
    >
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "240px 1fr",
          minHeight: 0,
        }}
      >
        {/* ---------- Schema rail ---------- */}
        <aside
          style={{
            borderRight: "1px solid var(--as-line)",
            padding: "var(--as-space-6) var(--as-space-5)",
            overflow: "auto",
            minHeight: 0,
          }}
        >
          <div
            className="as-input as-input--sm"
            style={{ marginBottom: "var(--as-space-5)" }}
          >
            <span style={{ color: "var(--as-text-tertiary)" }}>
              <SearchIcon />
            </span>
            <input placeholder="filter schema…" />
          </div>
          <div
            className="as-eyebrow"
            style={{
              padding: "0 var(--as-space-3) var(--as-space-3)",
            }}
          >
            orders-prod
          </div>
          {schema.map((t) => (
            <div key={t.name} style={{ marginBottom: "var(--as-space-2)" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--as-space-3)",
                  padding: "var(--as-space-3) var(--as-space-3)",
                  borderRadius: "var(--as-radius-sm)",
                  cursor: "pointer",
                  color: t.open
                    ? "var(--as-text-primary)"
                    : "var(--as-text-secondary)",
                  background: t.open ? "var(--as-surface-2)" : "transparent",
                }}
              >
                <Chevron open={t.open} />
                <DbIcon />
                <span
                  style={{
                    flex: 1,
                    fontFamily: "var(--as-font-mono)",
                    fontSize: "var(--as-text-12)",
                    minWidth: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {t.name}
                </span>
              </div>
              {t.open && (
                <div
                  style={{
                    marginLeft: 18,
                    paddingLeft: "var(--as-space-5)",
                    borderLeft: "1px solid var(--as-line-faint)",
                  }}
                >
                  {t.columns.map((c) => (
                    <div
                      key={c.name}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--as-space-3)",
                        padding: "var(--as-space-2) var(--as-space-3)",
                        fontSize: "var(--as-text-11)",
                        fontFamily: "var(--as-font-mono)",
                        color: "var(--as-text-secondary)",
                      }}
                    >
                      <span
                        className={`as-chip as-chip--${c.modality}`}
                        style={{
                          fontSize: 8,
                          padding: "0 var(--as-space-2)",
                          height: 14,
                        }}
                      >
                        {c.modality.toUpperCase()}
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>{c.name}</span>
                      <span
                        style={{
                          color: "var(--as-text-tertiary)",
                          fontSize: "var(--as-text-10)",
                        }}
                      >
                        {c.hint.split(" · ")[0]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </aside>

        {/* ---------- Editor + results ---------- */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          {/* Query tab strip (the open buffers) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              borderBottom: "1px solid var(--as-line)",
              height: 36,
              minHeight: 36,
            }}
          >
            {[
              "untitled",
              "q_8a3f12 · slow",
              "ann-recall-check",
            ].map((t, i) => {
              const isActive = i === 0;
              return (
                <div
                  key={t}
                  style={{
                    padding: "0 var(--as-space-6)",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--as-space-3)",
                    borderRight: "1px solid var(--as-line)",
                    fontSize: "var(--as-text-12)",
                    fontFamily: "var(--as-font-mono)",
                    color: isActive
                      ? "var(--as-text-primary)"
                      : "var(--as-text-tertiary)",
                    background: isActive ? "var(--as-bg)" : "transparent",
                    borderBottom: isActive
                      ? "2px solid var(--as-accent)"
                      : "2px solid transparent",
                    marginBottom: -1,
                  }}
                >
                  <span>{t}</span>
                  <CloseIcon />
                </div>
              );
            })}
            <span style={{ flex: 1 }} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-3)",
                padding: "0 var(--as-space-6)",
              }}
            >
              <button className="as-btn as-btn--ghost as-btn--sm">
                EXPLAIN
              </button>
              <button className="as-btn as-btn--secondary as-btn--sm">
                EXPLAIN ANALYZE
              </button>
              <button className="as-btn as-btn--primary as-btn--sm">
                Run <span className="as-kbd" style={{ marginLeft: "var(--as-space-2)" }}>⌘↵</span>
              </button>
            </div>
          </div>

          {/* Editor — v1 textarea. CodeMirror v6 lands in a future task. */}
          <div
            className="as-block-code"
            style={{
              flexShrink: 0,
              height: 220,
              borderRadius: 0,
              border: 0,
              borderBottom: "1px solid var(--as-line)",
              padding: "var(--as-space-5) var(--as-space-7)",
              fontSize: "var(--as-text-12)",
              lineHeight: "var(--as-leading-mono)",
              background: "var(--as-code-bg)",
              position: "relative",
            }}
          >
            <textarea
              aria-label="SQL editor"
              defaultValue={CANNED_QUERY}
              spellCheck={false}
              style={{
                width: "100%",
                height: "100%",
                resize: "none",
                border: 0,
                outline: 0,
                background: "transparent",
                color: "var(--as-text-primary)",
                fontFamily: "var(--as-font-mono)",
                fontSize: "var(--as-text-12)",
                lineHeight: "var(--as-leading-mono)",
                whiteSpace: "pre",
                overflow: "auto",
                padding: 0,
                margin: 0,
                caretColor: "var(--as-accent)",
              }}
            />
          </div>

          {/* Results region — tabs + table */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "0 var(--as-space-7)",
              minHeight: 38,
            }}
          >
            <Tabs tabs={tabs} active="table" />
            <span style={{ flex: 1 }} />
            <span
              style={{
                fontFamily: "var(--as-font-mono)",
                fontSize: "var(--as-text-11)",
                color: "var(--as-text-tertiary)",
              }}
            >
              42 ms · 10 rows · plan q_8a3f12
            </span>
          </div>

          {/* Results table */}
          <div style={{ flex: 1, overflow: "auto", minHeight: 0, padding: "0 var(--as-space-7) var(--as-space-7)" }}>
            <DataTable<ResultRow>
              cols={[
                {
                  key: "id",
                  label: "id",
                  width: "100px",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        color: "var(--as-text-tertiary)",
                      }}
                    >
                      {r.id}
                    </span>
                  ),
                },
                { key: "title", label: "title", width: "1fr" },
                {
                  key: "dist",
                  label: "dist",
                  width: "80px",
                  align: "right",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        color: "var(--as-modal-vector)",
                      }}
                    >
                      {r.dist}
                    </span>
                  ),
                },
                {
                  key: "fts",
                  label: "fts",
                  width: "72px",
                  align: "right",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        color: "var(--as-modal-text)",
                      }}
                    >
                      {r.fts}
                    </span>
                  ),
                },
                {
                  key: "team",
                  label: "team",
                  width: "100px",
                  render: (r) => (
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: "var(--as-text-11)",
                        color: "var(--as-modal-graph)",
                      }}
                    >
                      {r.team}
                    </span>
                  ),
                },
              ]}
              rows={results}
              rowKey={(r) => r.id}
            />
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}

/* ---------------------------------------------------------------------
   Tiny inline icons — stroke-only, currentColor, matching `.as-ico`
   ------------------------------------------------------------------- */

function SearchIcon(): React.ReactElement {
  return (
    <svg
      className="as-ico"
      width={13}
      height={13}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15 L20 20" />
    </svg>
  );
}

function Chevron({ open }: { open: boolean }): React.ReactElement {
  return (
    <svg
      className="as-ico"
      width={11}
      height={11}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform var(--as-dur-quick) var(--as-ease-default)" }}
    >
      <path d="M5 9 L12 16 L19 9" />
    </svg>
  );
}

function DbIcon(): React.ReactElement {
  return (
    <svg
      className="as-ico"
      width={13}
      height={13}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="12" cy="5" rx="8" ry="2.5" />
      <path d="M4 5 V19 a8 2.5 0 0 0 16 0 V5" />
      <path d="M4 12 a8 2.5 0 0 0 16 0" />
    </svg>
  );
}

function CloseIcon(): React.ReactElement {
  return (
    <svg
      className="as-ico"
      width={10}
      height={10}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 6 L18 18" />
      <path d="M18 6 L6 18" />
    </svg>
  );
}
