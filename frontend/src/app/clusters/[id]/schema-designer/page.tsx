/**
 * W9.1 · Schema designer
 *
 * SVG canvas with 8 nodes and 9 ROW REF edges (the schema literally
 * is a graph). Each node shows table name, row count, and modality
 * chips. Right rail is the selected table (`documents`) with
 * outgoing/incoming edges and the index list.
 *
 * Active sidebar id: "databases" (cluster scope).
 * Server Component — no client state. The SVG is static (no pan/zoom
 * per the W9.1 brief).
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { PageHeader, Ico } from "@/components/atoms";

/* ---------------------------------------------------------------------
   Mock data — the 8-table schema (hand-placed positions)
   ------------------------------------------------------------------- */

type NodeTuple = readonly [name: string, x: number, y: number, mods: string, rows: string];
type EdgeTuple = readonly [a: number, b: number, label: string];

const NODES: ReadonlyArray<NodeTuple> = [
  ["users",            220, 220, "rel,gph",      "412 rows"],
  ["organizations",    420, 100, "rel",          "8 rows"],
  ["teams",            420, 340, "rel,gph",      "24 rows"],
  ["documents",        680, 220, "rel,vec,txt,gph", "8,420 rows"],
  ["comments",         920, 140, "rel,gph,vec",  "12,802 rows"],
  ["embeddings_v1",    920, 320, "vec",          "8,420 rows · deprecating"],
  ["sessions",         260, 440, "rel,gph",      "23,109 rows"],
  ["audit_log",        680, 470, "rel",          "1.2M rows · partitioned"],
] as const;

const EDGES: ReadonlyArray<EdgeTuple> = [
  [0, 1, "org_id"],
  [0, 2, "team_id"],
  [2, 1, "org_id"],
  [3, 0, "author_node"],
  [3, 5, "embedding_legacy"],
  [4, 3, "doc_id"],
  [4, 0, "author_id"],
  [6, 0, "user_id"],
  [7, 0, "actor"],
] as const;

/* ---------------------------------------------------------------------
   Page
   ------------------------------------------------------------------- */

export default async function SchemaDesignerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  const { id } = await params;
  const clusterLabel = id || "acme-prod";

  return (
    <ClusterShell
      active="databases"
      crumbs={[clusterLabel, "orders-prod", "Schema designer"]}
    >
      <PageHeader
        eyebrow="orders-prod · 8 tables · 9 ROW REF edges"
        title="Schema designer"
        sub="The schema literally is a graph. ROW REF columns are typed edges — first-class enough that the planner indexes them with CSR."
        right={
          <>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="download" size={13} /> SVG · DOT
            </button>
            <button type="button" className="as-btn as-btn--primary as-btn--sm">
              <Ico name="plus" size={13} /> New table
            </button>
          </>
        }
      />

      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "1fr 320px",
          minHeight: 0,
        }}
      >
        {/* ---------- Graph canvas ---------- */}
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            background: "var(--as-bg)",
          }}
        >
          {/* Faint grid background (32px) */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0.5,
              backgroundImage:
                "linear-gradient(var(--as-line-faint) 1px, transparent 1px), " +
                "linear-gradient(90deg, var(--as-line-faint) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          <svg
            viewBox="0 0 1080 580"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
            }}
            role="img"
            aria-label="Schema graph: 8 tables, 9 ROW REF edges"
          >
            {/* Edges — dashed graphite lines drawn from the right edge of
                the source card to the left edge of the target card. */}
            {EDGES.map(([a, b, label], i) => {
              const src = NODES[a];
              const dst = NODES[b];
              if (!src || !dst) return null;
              const [, x1, y1] = src;
              const [, x2, y2] = dst;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              return (
                <g key={`e-${i}`}>
                  <line
                    x1={x1 + 80}
                    y1={y1 + 24}
                    x2={x2 + 80}
                    y2={y2 + 24}
                    stroke="var(--as-modal-graph)"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                    opacity={0.55}
                  />
                  <text
                    x={mx + 80}
                    y={my + 20}
                    fontSize={9}
                    fill="var(--as-text-tertiary)"
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      letterSpacing: 0,
                    }}
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            {/* Nodes — table cards with name, row count, and modality chips */}
            {NODES.map(([name, x, y, mods, rows], i) => {
              const isSelected = name === "documents";
              return (
                <g key={`n-${i}`} transform={`translate(${x}, ${y})`}>
                  <rect
                    width={160}
                    height={48}
                    rx={4}
                    fill="var(--as-surface-1)"
                    stroke={isSelected ? "var(--as-accent)" : "var(--as-line)"}
                    strokeWidth={1}
                  />
                  <text
                    x={14}
                    y={20}
                    fontSize={12.5}
                    fill="var(--as-text-primary)"
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      letterSpacing: 0,
                    }}
                  >
                    {name}
                  </text>
                  <text
                    x={14}
                    y={36}
                    fontSize={10}
                    fill="var(--as-text-tertiary)"
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      letterSpacing: 0,
                    }}
                  >
                    {rows}
                  </text>
                  {/* Modality chip squares (color, no label) */}
                  <g transform="translate(108, 8)">
                    {mods.split(",").map((m, j) => (
                      <rect
                        key={`${name}-${m}-${j}`}
                        x={j * 12}
                        y={0}
                        width={10}
                        height={10}
                        rx={2}
                        fill={`var(--as-modal-${m})`}
                        opacity={0.55}
                      />
                    ))}
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Legend — bottom-left */}
          <div
            style={{
              position: "absolute",
              left: 16,
              bottom: 16,
              padding: "var(--as-space-3) var(--as-space-5)",
              border: "1px solid var(--as-line)",
              background: "var(--as-surface-2)",
              borderRadius: "var(--as-radius-sm)",
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            {(
              [
                ["REL", "rel"],
                ["VEC", "vec"],
                ["TXT", "txt"],
                ["GPH (edge)", "gph"],
              ] as const
            ).map(([label, m]) => (
              <span
                key={m}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontFamily: "var(--as-font-mono)",
                  fontSize: 10.5,
                  color: "var(--as-text-secondary)",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 10,
                    height: 10,
                    background: `var(--as-modal-${m})`,
                    borderRadius: 2,
                    opacity: 0.55,
                  }}
                />
                {label}
              </span>
            ))}
          </div>

          {/* Zoom controls — top-right (decorative; not interactive) */}
          <div
            style={{
              position: "absolute",
              right: 16,
              top: 16,
              display: "flex",
              flexDirection: "column",
              border: "1px solid var(--as-line)",
              borderRadius: "var(--as-radius-sm)",
              background: "var(--as-surface-1)",
            }}
          >
            <button
              type="button"
              className="as-btn as-btn--ghost as-btn--icon as-btn--sm"
              style={{ borderRadius: 0 }}
              aria-label="Zoom in"
            >
              <Ico name="plus" size={13} />
            </button>
            <button
              type="button"
              className="as-btn as-btn--ghost as-btn--icon as-btn--sm"
              style={{
                borderRadius: 0,
                borderTop: "1px solid var(--as-line-faint)",
              }}
              aria-label="Zoom out"
            >
              <Ico name="minus" size={13} />
            </button>
          </div>
        </div>

        {/* ---------- Selected rail — `documents` ---------- */}
        <aside
          style={{
            borderLeft: "1px solid var(--as-line)",
            padding: "var(--as-space-6) var(--as-space-7)",
            overflow: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "var(--as-space-5)",
          }}
        >
          <div>
            <div
              className="as-eyebrow"
              style={{
                color: "var(--as-accent)",
                marginBottom: 4,
              }}
            >
              Selected · table
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: "var(--as-font-display)",
                fontSize: 20,
                fontWeight: "var(--as-weight-medium)",
              }}
            >
              documents
            </h2>
            <div
              style={{
                fontFamily: "var(--as-font-mono)",
                fontSize: 11,
                color: "var(--as-text-tertiary)",
                marginTop: 4,
              }}
            >
              orders-prod.documents · 8,420 rows · 218 MB · 24 files
            </div>
            <div
              style={{
                display: "flex",
                gap: "var(--as-space-2)",
                marginTop: 10,
                flexWrap: "wrap",
              }}
            >
              <span className="as-chip as-chip--rel">
                <span className="as-chip-dot" />REL
              </span>
              <span className="as-chip as-chip--vec">
                <span className="as-chip-dot" />VEC
              </span>
              <span className="as-chip as-chip--txt">
                <span className="as-chip-dot" />TXT
              </span>
              <span className="as-chip as-chip--gph">
                <span className="as-chip-dot" />GPH
              </span>
            </div>
          </div>

          <div>
            <div className="as-eyebrow" style={{ marginBottom: 6 }}>
              Outgoing edges
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--as-text-primary)",
                fontFamily: "var(--as-font-mono)",
                lineHeight: 1.6,
              }}
            >
              author_node → users.id
              <br />
              embedding_legacy → embeddings_v1.id
            </div>
          </div>

          <div>
            <div className="as-eyebrow" style={{ marginBottom: 6 }}>
              Incoming edges
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--as-text-primary)",
                fontFamily: "var(--as-font-mono)",
                lineHeight: 1.6,
              }}
            >
              comments.doc_id ← comments
            </div>
          </div>

          <div>
            <div className="as-eyebrow" style={{ marginBottom: 6 }}>
              Indexes
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--as-text-primary)",
                fontFamily: "var(--as-font-mono)",
                lineHeight: 1.65,
              }}
            >
              pk_id · B-tree
              <br />
              idx_title · FST + positions
              <br />
              idx_body · FST + HNSW(m=32)
              <br />
              idx_team · B-tree · zone-map
              <br />
              edge_author · CSR fwd + rev
            </div>
          </div>

          <button
            type="button"
            className="as-btn as-btn--primary as-btn--sm"
            style={{ marginTop: "auto" }}
          >
            Open table detail →
          </button>
        </aside>
      </div>
    </ClusterShell>
  );
}
