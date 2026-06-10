# 33 · Schema designer

> SVG canvas with 8 nodes and 9 ROW REF edges (the schema literally is a graph). Each node shows table name, row count, and modality chips. Right rail is the selected table (`documents`) with outgoing/incoming edges and the index list.

| | |
|---|---|
| **Section** | Database / table / object |
| **Component** | `SchemaDesigner` |
| **Source file** | [`stage4-all-l3.jsx`](../../stage4-all-l3.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

The schema literally is a graph. ROW REF columns are typed edges — first-class enough that the planner indexes them with CSR.

## Components & tokens used

`ClusterShell` · `SVG` · `as-chip--rel/vec/txt/gph` · `as-radius-sm` · `as-modal-graph`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function SchemaDesigner() {
  // Hand-placed positions for a representative 8-table schema
  const nodes = [
    ["users",            220, 220, "rel,gph", "412 rows"],
    ["organizations",    420, 100, "rel",     "8 rows"],
    ["teams",            420, 340, "rel,gph", "24 rows"],
    ["documents",        680, 220, "rel,vec,txt,gph", "8,420 rows"],
    ["comments",         920, 140, "rel,gph,vec", "12,802 rows"],
    ["embeddings_v1",    920, 320, "vec", "8,420 rows · deprecating"],
    ["sessions",         260, 440, "rel,gph", "23,109 rows"],
    ["audit_log",        680, 470, "rel", "1.2M rows · partitioned"],
  ];
  const edges = [
    [0, 1, "org_id"],
    [0, 2, "team_id"],
    [2, 1, "org_id"],
    [3, 0, "author_node"],
    [3, 5, "embedding_legacy"],
    [4, 3, "doc_id"],
    [4, 0, "author_id"],
    [6, 0, "user_id"],
    [7, 0, "actor"],
  ];
  const modColor = (m) => ({
    rel: "var(--as-modal-relational)",
    vec: "var(--as-modal-vector)",
    txt: "var(--as-modal-text)",
    gph: "var(--as-modal-graph)",
  })[m];

  return (
    <ClusterShell active="databases" crumbs={["acme-prod", "orders-prod", "Schema designer"]}>
      <PageHeader
        eyebrow="orders-prod · 8 tables · 9 ROW REF edges"
        title="Schema designer"
        sub="The schema literally is a graph. ROW REF columns are typed edges — first-class enough that the planner indexes them with CSR."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="download" sz={13} /> SVG · DOT</button>
          <button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> New table</button>
        </>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 320px", minHeight: 0 }}>
        {/* Graph canvas */}
        <div style={{ position: "relative", overflow: "hidden", background: "var(--as-bg)" }}>
          {/* grid */}
          <div style={{
            position: "absolute", inset: 0, opacity: 0.5,
            backgroundImage:
              "linear-gradient(var(--as-line-faint) 1px, transparent 1px), " +
              "linear-gradient(90deg, var(--as-line-faint) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }} />
          <svg viewBox="0 0 1080 580" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
            {/* edges */}
            {edges.map(([a, b, label], i) => {
              const [, x1, y1] = nodes[a]; const [, x2, y2] = nodes[b];
              const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2;
              return (
                <g key={i}>
                  <line x1={x1 + 80} y1={y1 + 24} x2={x2 + 80} y2={y2 + 24}
                        stroke="var(--as-modal-graph)" strokeWidth="1" strokeDasharray="3 3" opacity="0.55" />
                  <text x={mx + 80} y={my + 20} fontSize="9" fill="var(--as-text-tertiary)"
                        style={{ fontFamily: "var(--as-font-mono)", letterSpacing: 0 }}>{label}</text>
                </g>
              );
            })}
            {/* nodes */}
            {nodes.map(([name, x, y, mods, rows], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <rect width="160" height="48" rx="4" fill="var(--as-surface-1)" stroke={name === "documents" ? "var(--as-accent)" : "var(--as-line)"} strokeWidth="1" />
                <text x="14" y="20" fontSize="12.5" fill="var(--as-text-primary)" style={{ fontFamily: "var(--as-font-mono)" }}>{name}</text>
                <text x="14" y="36" fontSize="10" fill="var(--as-text-tertiary)" style={{ fontFamily: "var(--as-font-mono)" }}>{rows}</text>
                {/* chips */}
                <g transform="translate(108, 8)">
                  {mods.split(",").map((m, j) => (
                    <rect key={j} x={j * 12} y={0} width="10" height="10" rx="2" fill={modColor(m)} opacity="0.55" />
                  ))}
                </g>
              </g>
            ))}
          </svg>

          {/* legend */}
          <div style={{ position: "absolute", left: 16, bottom: 16, padding: "8px 12px", border: "1px solid var(--as-line)", background: "var(--as-surface-2)", borderRadius: "var(--as-radius-sm)", display: "flex", alignItems: "center", gap: 14 }}>
            {[["REL", "rel"], ["VEC", "vec"], ["TXT", "txt"], ["GPH (edge)", "gph"]].map(([l, m]) => (
              <span key={l} style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "var(--as-font-mono)", fontSize: 10.5, color: "var(--as-text-secondary)" }}>
                <span style={{ width: 10, height: 10, background: modColor(m), borderRadius: 2, opacity: 0.55 }} />{l}
              </span>
            ))}
          </div>
          {/* zoom */}
          <div style={{ position: "absolute", right: 16, top: 16, display: "flex", flexDirection: "column", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-sm)", background: "var(--as-surface-1)" }}>
            <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm" style={{ borderRadius: 0 }}><Ico n="plus" sz={13} /></button>
            <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm" style={{ borderRadius: 0, borderTop: "1px solid var(--as-line-faint)" }}><Ico n="minus" sz={13} /></button>
          </div>
        </div>

        {/* Selected — documents */}
        <aside style={{ borderLeft: "1px solid var(--as-line)", padding: "16px 18px", overflow: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <div className="as-eyebrow" style={{ color: "var(--as-accent)", marginBottom: 4 }}>Selected · table</div>
            <h2 style={{ margin: 0, fontFamily: "var(--as-font-display)", fontSize: 20, fontWeight: 500 }}>documents</h2>
            <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", marginTop: 4 }}>
              orders-prod.documents · 8,420 rows · 218 MB · 24 files
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              <span className="as-chip as-chip--rel"><span className="as-chip-dot" />REL</span>
              <span className="as-chip as-chip--vec"><span className="as-chip-dot" />VEC</span>
              <span className="as-chip as-chip--txt"><span className="as-chip-dot" />TXT</span>
              <span className="as-chip as-chip--gph"><span className="as-chip-dot" />GPH</span>
            </div>
          </div>

          <div>
            <div className="as-eyebrow" style={{ marginBottom: 6 }}>Outgoing edges</div>
            <div style={{ fontSize: 12, color: "var(--as-text-primary)", fontFamily: "var(--as-font-mono)" }}>
              author_node → users.id<br />
              embedding_legacy → embeddings_v1.id
            </div>
          </div>
          <div>
            <div className="as-eyebrow" style={{ marginBottom: 6 }}>Incoming edges</div>
            <div style={{ fontSize: 12, color: "var(--as-text-primary)", fontFamily: "var(--as-font-mono)" }}>
              comments.doc_id ← comments
            </div>
          </div>
          <div>
            <div className="as-eyebrow" style={{ marginBottom: 6 }}>Indexes</div>
            <div style={{ fontSize: 12, color: "var(--as-text-primary)", fontFamily: "var(--as-font-mono)", lineHeight: 1.65 }}>
              pk_id · B-tree<br />
              idx_title · FST + positions<br />
              idx_body · FST + HNSW(m=32)<br />
              idx_team · B-tree · zone-map<br />
              edge_author · CSR fwd + rev
            </div>
          </div>
          <button className="as-btn as-btn--primary as-btn--sm" style={{ marginTop: "auto" }}>Open table detail →</button>
        </aside>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
