# 13 · Query workbench

> Three regions: schema rail (tables with modality chips per column), the editor (mono, syntax-token spans), the results region (Table / JSON / Chart / Plan / Telemetry / History tabs). Run is brass; EXPLAIN ANALYZE is the considered secondary.

| | |
|---|---|
| **Section** | Cluster — daily surface |
| **Component** | `Workbench` |
| **Source file** | [`stage4-all-cluster-obs.jsx`](../../stage4-all-cluster-obs.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Daily work surface. Multi-tab queries; ⌘↵ to run; plan is a peer to results, not a hidden dialog.

## Components & tokens used

`ClusterShell` · `as-block-code` · `as-tk-kw` · `as-tk-str` · `as-tk-num` · `as-chip--rel/vec/txt/gph` · `DataTable`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Workbench() {
  return (
    <ClusterShell active="workbench" crumbs={["acme-prod", "Workbench", "untitled"]}>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "240px 1fr", minHeight: 0 }}>
        {/* Schema rail */}
        <aside style={{ borderRight: "1px solid var(--as-line)", padding: "14px 12px", overflow: "auto" }}>
          <div className="as-input as-input--sm" style={{ marginBottom: 12 }}>
            <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
            <input placeholder="filter schema…" />
          </div>
          <div className="as-eyebrow" style={{ padding: "0 8px 6px" }}>orders-prod</div>
          {[
            ["documents", true, [
              ["id", "rel", "uuid · PK"],
              ["title", "txt", "text · FST"],
              ["body", "txt", "text · EMBED FROM"],
              ["embedding", "vec", "vector(1536) · HNSW"],
              ["author_node", "gph", "ROW REF users"],
              ["created_at", "rel", "timestamptz"],
            ]],
            ["users", false, []],
            ["sessions", false, []],
            ["audit_log", false, []],
            ["_system.files", false, []],
          ].map(([name, open, cols]) => (
            <div key={name} style={{ marginBottom: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: "var(--as-radius-sm)", cursor: "pointer", color: open ? "var(--as-text-primary)" : "var(--as-text-secondary)", background: open ? "var(--as-surface-2)" : "transparent" }}>
                <Ico n={open ? "chev_d" : "chev_r"} sz={11} />
                <Ico n="db" sz={13} />
                <span style={{ flex: 1, fontFamily: "var(--as-font-mono)", fontSize: 12 }}>{name}</span>
              </div>
              {open && (
                <div style={{ marginLeft: 18, paddingLeft: 12, borderLeft: "1px solid var(--as-line-faint)" }}>
                  {cols.map(([c, m, t]) => (
                    <div key={c} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 8px", fontSize: 11, fontFamily: "var(--as-font-mono)", color: "var(--as-text-secondary)" }}>
                      <span className={`as-chip as-chip--${m}`} style={{ fontSize: 8, padding: "0 4px", height: 14 }}>{m.toUpperCase()}</span>
                      <span style={{ flex: 1 }}>{c}</span>
                      <span style={{ color: "var(--as-text-tertiary)", fontSize: 10 }}>{t.split(" · ")[0]}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </aside>

        {/* Editor + results */}
        <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          {/* Tabs */}
          <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid var(--as-line)", height: 36 }}>
            {["untitled", "q_8a3f12 · slow", "ann-recall-check"].map((t, i) => (
              <div key={t} style={{
                padding: "0 14px", height: "100%", display: "flex", alignItems: "center", gap: 8,
                borderRight: "1px solid var(--as-line)",
                fontSize: 12, fontFamily: "var(--as-font-mono)",
                color: i === 0 ? "var(--as-text-primary)" : "var(--as-text-tertiary)",
                background: i === 0 ? "var(--as-bg)" : "transparent",
                borderBottom: i === 0 ? "2px solid var(--as-accent)" : "2px solid transparent",
                marginBottom: -1,
              }}>
                <span>{t}</span>
                <Ico n="x" sz={10} />
              </div>
            ))}
            <span style={{ flex: 1 }} />
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 14px" }}>
              <button className="as-btn as-btn--ghost as-btn--sm">EXPLAIN</button>
              <button className="as-btn as-btn--secondary as-btn--sm">EXPLAIN ANALYZE</button>
              <button className="as-btn as-btn--primary as-btn--sm">
                Run <span className="as-kbd" style={{ marginLeft: 4 }}>⌘↵</span>
              </button>
            </div>
          </div>

          {/* Editor */}
          <div className="as-block-code" style={{ flexShrink: 0, height: 220, borderRadius: 0, border: 0, borderBottom: "1px solid var(--as-line)", padding: "14px 18px", fontSize: 12.5, lineHeight: 1.6 }}>
<pre style={{ margin: 0 }}>{`-- finance — last 30 days · top-10 docs semantically near "exposure netting"
-- with full-text rank + graph filter (only docs authored by Finance team)
`}<span className="as-tk-com">{`-- snapshot 0x7F4B91 · txn read-only`}</span>{`

`}<span className="as-tk-kw">SELECT</span>{` d.id,
       d.title,
       d.body `}<span className="as-tk-pun">{`<->`}</span>{` `}<span className="as-tk-fn">EMBED</span>{`(`}<span className="as-tk-str">'exposure netting'</span>{`, `}<span className="as-tk-str">'oai/text-3-large@v1'</span>{`) `}<span className="as-tk-kw">AS</span>{` dist,
       ts_rank(d.body, `}<span className="as-tk-str">'exposure netting'</span>{`)              `}<span className="as-tk-kw">AS</span>{` fts,
       a.team                                              `}<span className="as-tk-kw">AS</span>{` author_team
`}<span className="as-tk-kw">FROM</span>{`   documents d
`}<span className="as-tk-kw">JOIN</span>{`   `}<span className="as-tk-fn">PATH</span>{` (d `}<span className="as-tk-pun">-[author]-&gt;</span>{` a) `}<span className="as-tk-kw">ON</span>{` a.id = d.author_node
`}<span className="as-tk-kw">WHERE</span>{` d.created_at &gt; now() - `}<span className="as-tk-fn">interval</span>{` `}<span className="as-tk-str">'30 days'</span>{`
  `}<span className="as-tk-kw">AND</span>{` a.team = `}<span className="as-tk-str">'Finance'</span>{`
`}<span className="as-tk-kw">ORDER BY</span>{` dist `}<span className="as-tk-kw">ASC</span>{`
`}<span className="as-tk-kw">LIMIT</span>{` `}<span className="as-tk-num">10</span>{`;`}</pre>
          </div>

          {/* Results tabs */}
          <div style={{ display: "flex", alignItems: "center", padding: "0 18px", borderBottom: "1px solid var(--as-line)", gap: 16, fontSize: 12, color: "var(--as-text-tertiary)", height: 38 }}>
            {["Table · 10 rows", "JSON", "Chart", "Plan", "Telemetry", "History · 100"].map((t, i) => (
              <span key={t} style={{ padding: "10px 0", borderBottom: i === 0 ? "2px solid var(--as-accent)" : "2px solid transparent", marginBottom: -1, color: i === 0 ? "var(--as-text-primary)" : "var(--as-text-tertiary)", cursor: "pointer", fontFamily: "var(--as-font-mono)" }}>{t}</span>
            ))}
            <span style={{ flex: 1 }} />
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>42 ms · 10 rows · plan q_8a3f12</span>
          </div>

          {/* Results table */}
          <div style={{ flex: 1, overflow: "auto" }}>
            <DataTable
              cols={["id", "title", "dist", "fts", "team"]}
              rows={[
                ["doc_8420", "Q4 close — exposure netting note",  "0.182", "0.86", "Finance"],
                ["doc_8419", "Counterparty risk approval memo",   "0.214", "0.71", "Finance"],
                ["doc_8414", "FX hedge restructuring brief",      "0.221", "0.68", "Finance"],
                ["doc_8389", "Daily exposure rollup · oct",        "0.234", "0.81", "Finance"],
                ["doc_8377", "Netting set boundaries Q3",         "0.241", "0.58", "Finance"],
                ["doc_8331", "Margin posting forecast Nov",       "0.262", "0.42", "Finance"],
                ["doc_8294", "Counterparty credit ladder",        "0.273", "0.31", "Finance"],
                ["doc_8255", "Quarterly stress-test commentary",  "0.288", "0.39", "Finance"],
              ].map(([id, t, d, f, team]) => [
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{id}</span>,
                <span style={{ fontSize: 12.5 }}>{t}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-modal-vector)" }}>{d}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-modal-text)" }}>{f}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-modal-graph)" }}>{team}</span>,
              ])}
            />
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
