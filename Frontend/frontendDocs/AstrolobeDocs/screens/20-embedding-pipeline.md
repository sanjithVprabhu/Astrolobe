# 20 · Embedding pipeline

> Three model cards across the top with queue depth, drain ETA, throughput, latency, error rate, cache hit. Job queue table on the left, error breakdown + throughput sparkline on the right.

| | |
|---|---|
| **Section** | Cluster — AI lifecycle |
| **Component** | `EmbeddingPipeline` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

System-owned embedding lifecycle made operable. Source text is never persisted in the audit trail.

## Components & tokens used

`ClusterShell` · `KPI` · `Sparkline` · `MiniBars` · `DataTable` · `as-chip--success` · `as-chip--warn`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function EmbeddingPipeline() {
  return (
    <ClusterShell active="embedding-pipeline" crumbs={["acme-prod", "Embedding pipeline"]}>
      <PageHeader
        eyebrow="3 active models · 142 columns · 0 failing"
        title="Embedding pipeline"
        sub="System-owned lifecycle. Queues, cache, retries, migrations — all here. Source text never persisted in the audit trail."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="ext" sz={13} /> Failure webhook</button>
          <button className="as-btn as-btn--secondary as-btn--sm">Settings</button>
        </>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Model strip */}
        <div>
          <div className="as-eyebrow" style={{ marginBottom: 8 }}>Models · queue · throughput · cache</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {[
              ["openai/text-3-large@v1", "1536d · cosine", "active",   "0",   "—",     "412 jobs/s", "1.4s p99", "0.0%", "94%"],
              ["openai/text-3-small@v1", "512d · cosine",  "migrating", "412","6 min", "210 jobs/s", "0.8s p99", "0.0%", "92%"],
              ["local/bge-large-en@v1.5","1024d · cosine", "active",   "0",   "—",     "2.1k jobs/s","48ms p99", "0.0%", "88%"],
            ].map(([name, spec, state, depth, drain, tput, lat, err, cache]) => (
              <div key={name} style={{ padding: "14px 16px", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12.5, color: "var(--as-text-primary)" }}>{name}</span>
                  <span style={{ flex: 1 }} />
                  <span className={`as-chip ${state === "migrating" ? "as-chip--warn" : "as-chip--success"}`}><span className="as-chip-dot" />{state}</span>
                </div>
                <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", marginTop: 4 }}>{spec}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
                  {[
                    ["queue depth", depth],
                    ["drain ETA", drain],
                    ["throughput", tput],
                    ["latency", lat],
                    ["error rate", err],
                    ["cache hit", cache],
                  ].map(([k, v]) => (
                    <div key={k} style={{ fontSize: 11.5 }}>
                      <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 10, color: "var(--as-text-tertiary)", letterSpacing: 0 }}>{k}</div>
                      <div style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-primary)" }}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Jobs table + errors */}
        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }}>
          <Card2 title="Job queue" subtitle="_system.embedding_jobs · 412 rows · status filter" pad={false}
            right={<>
              <button className="as-btn as-btn--ghost as-btn--sm">Re-enqueue failed</button>
              <button className="as-btn as-btn--ghost as-btn--sm">Pause workers</button>
            </>}>
            <DataTable
              cols={["Job", "Row", "Col", "Model", "Status", "Retry", "Enqueued"]}
              rows={[
                ["j_4a1882", "doc_8420", "body_embedding_v2", "text-3-small@v1", "running",   "0", "12s ago"],
                ["j_4a1881", "doc_8419", "body_embedding_v2", "text-3-small@v1", "pending",   "0", "12s ago"],
                ["j_4a1880", "doc_8418", "body_embedding_v2", "text-3-small@v1", "pending",   "0", "12s ago"],
                ["j_4a1879", "doc_8417", "body_embedding_v2", "text-3-small@v1", "completed", "0", "18s ago"],
                ["j_4a1812", "doc_8244", "body_embedding_v2", "text-3-small@v1", "failed",    "3", "4m ago"],
                ["j_4a1808", "doc_8231", "body_embedding_v2", "text-3-small@v1", "failed",    "3", "8m ago"],
                ["j_4a1802", "doc_8214", "body_embedding_v2", "text-3-small@v1", "completed", "1", "12m ago"],
                ["j_4a1781", "doc_8198", "body_embedding_v2", "text-3-small@v1", "completed", "0", "14m ago"],
              ].map(([j, r, c, m, s, retry, ts]) => [
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-accent)" }}>{j}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{r}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{c}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{m}</span>,
                <span className={`as-chip ${s === "completed" ? "as-chip--success" : s === "failed" ? "as-chip--critical" : s === "running" ? "as-chip--accent" : ""}`}>{s}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: retry === "0" ? "var(--as-text-tertiary)" : "var(--as-warn)" }}>{retry}</span>,
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{ts}</span>,
              ])}
            />
          </Card2>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, minHeight: 0 }}>
            <Card2 title="Error breakdown · 7d" subtitle="grouped by classifier">
              {[
                ["transient · should-retry exhausted", 2,  "text-3-small @ openai · rate-limited", "var(--as-warn)"],
                ["persistent · 4xx / auth",            0,  "—",                                    "var(--as-success)"],
                ["hard · input too long",              4,  "documents.body > 12k tokens",          "var(--as-critical)"],
                ["hard · dimension mismatch",          0,  "—",                                    "var(--as-success)"],
              ].map(([k, c, ex, color], i) => (
                <div key={k} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 0", borderBottom: i < 3 ? "1px solid var(--as-line-faint)" : 0 }}>
                  <span style={{ width: 28, textAlign: "right", fontFamily: "var(--as-font-display)", fontSize: 18, fontWeight: 500, color, letterSpacing: "-0.012em" }}>{c}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12.5 }}>{k}</div>
                    <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 10.5, color: "var(--as-text-tertiary)" }}>{ex}</div>
                  </div>
                </div>
              ))}
            </Card2>
            <Card2 title="Throughput · 1h">
              <Sparkline data={[212, 318, 420, 510, 588, 612, 580, 524, 488, 412, 380, 408, 442, 488, 520, 580, 612, 624, 612, 588]} w={400} h={72} />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>
                <span>1h ago</span>
                <span style={{ color: "var(--as-text-primary)" }}>588 jobs/s now</span>
                <span>now</span>
              </div>
            </Card2>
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
