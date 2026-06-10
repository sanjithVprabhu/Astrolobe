# 21 · Model registry

> Catalog table: name, provider, dim, distance, local-only flag, status, used-by count, concurrency, added. Detail card beneath: configuration + the 12 columns that consume the selected model.

| | |
|---|---|
| **Section** | Cluster — AI lifecycle |
| **Component** | `ModelRegistry` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Models are first-class catalog objects. Adding, deprecating, rotating them is an audited DDL action.

## Components & tokens used

`ClusterShell` · `DataTable` · `as-chip--success`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function ModelRegistry() {
  return (
    <ClusterShell active="model-registry" crumbs={["acme-prod", "Model registry"]}>
      <PageHeader
        eyebrow="catalog · privileged DDL · spec part XVIII"
        title="Model registry"
        sub="Models are first-class catalog objects. Adding, deprecating, and rotating them is an audited action — like any DDL."
        right={<button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> Add model</button>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
        <DataTable
          dense={false}
          cols={["Name", "Provider", "Dim", "Distance", "Local?", "Status", "Used by", "Concurrency", "Added"]}
          rows={[
            ["openai/text-3-large@v1", "openai · api.openai.com",      "1536", "cosine",  "no",  "active",      "12 cols",  "32 · 16/s", "2026-08-12"],
            ["openai/text-3-small@v1", "openai · api.openai.com",      "512",  "cosine",  "no",  "active",      "84 cols",  "64 · 24/s", "2026-08-12"],
            ["local/bge-large-en@v1.5","local · onnx · gpu1.t4",       "1024", "cosine",  "yes", "active",      "46 cols",  "8  · 240/s","2026-09-02"],
            ["cohere/embed-v3@v1",     "cohere · api.cohere.com",      "1024", "dot",     "no",  "active",      "0 cols",   "16 · 8/s",  "2026-10-04"],
            ["openai/text-ada-002@v1", "openai · api.openai.com",      "1536", "cosine",  "no",  "deprecated",  "0 cols",   "—",         "2026-04-18"],
            ["local/e5-base-v2@v1",    "local · onnx · cpu",           "768",  "cosine",  "yes", "deprecated",  "0 cols",   "—",         "2026-03-22"],
          ].map(([n, p, d, dist, loc, st, used, conc, added]) => [
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-primary)" }}>{n}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{p}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-modal-vector)" }}>{d}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{dist}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: loc === "yes" ? "var(--as-success)" : "var(--as-text-tertiary)" }}>{loc}</span>,
            <span className={`as-chip ${st === "active" ? "as-chip--success" : ""}`}><span className="as-chip-dot" />{st}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{used}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{conc}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{added}</span>,
          ])}
        />

        <Card2 title="Detail · openai/text-3-large@v1" subtitle="version history · usage · audit">
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 18 }}>
            <div>
              <div className="as-eyebrow" style={{ marginBottom: 8 }}>Configuration</div>
              <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 16px", fontSize: 12.5 }}>
                {[
                  ["Endpoint", "api.openai.com/v1/embeddings"],
                  ["API key", "kms://aws/alias/ll-secrets · acme-prod-emb-key-2"],
                  ["Dimension", "1536"],
                  ["Distance metric", "cosine"],
                  ["Local-only flag", "no — columns with local_model_only constraint reject this"],
                  ["Concurrency", "32 in-flight"],
                  ["Batch size", "96 inputs · 8k tokens cap"],
                  ["Rate limit", "16 req/s · 240k tokens/min"],
                  ["Timeout", "5 s · 1 retry on transient"],
                ].map(([k, v]) => (
                  <React.Fragment key={k}>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{k}</span>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-text-secondary)" }}>{v}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
            <div>
              <div className="as-eyebrow" style={{ marginBottom: 8 }}>Used by · 12 columns</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {[
                  "documents.body_embedding",
                  "documents.title_embedding",
                  "memos.body_embedding",
                  "tickets.summary_embedding",
                  "contracts.clause_embedding",
                  "+ 7 more",
                ].map((c, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: i < 5 ? "1px solid var(--as-line-faint)" : 0, fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: i < 5 ? "var(--as-text-primary)" : "var(--as-text-tertiary)" }}>
                    <Ico n={i < 5 ? "files" : "more"} sz={11} />
                    <span>{c}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card2>
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
