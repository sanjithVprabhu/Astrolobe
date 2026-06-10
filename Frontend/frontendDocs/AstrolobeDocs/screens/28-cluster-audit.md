# 28 · Audit log — cluster

> Filter chips (auth, DDL, grant, policy, model, embed-api), append-only event table. Source text is never logged — the audit trail isn't an exfiltration vector.

| | |
|---|---|
| **Section** | Cluster — security |
| **Component** | `ClusterAudit` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

Append-only authentication, DDL, RBAC, RLS, model registry, and embedding API events. v2 adds hash-chained tamper-evidence.

## Components & tokens used

`ClusterShell` · `DataTable` · `as-chip--accent` · `as-chip` · `as-critical` · `as-success` · `as-warn`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function ClusterAudit() {
  return (
    <ClusterShell active="audit-c" crumbs={["acme-prod", "Audit log"]}>
      <PageHeader
        eyebrow="append-only · v2 adds hash-chained tamper-evidence"
        title="Audit log · cluster"
        sub="Authentication, DDL, RBAC, RLS, model registry, embedding API. Source text is never logged — the audit trail isn't an exfiltration vector."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="ext" sz={13} /> SIEM forwarding</button>
          <button className="as-btn as-btn--secondary as-btn--sm"><Ico n="download" sz={13} /> Export</button>
        </>}
      />

      <div style={{ display: "flex", gap: 8, padding: "10px 28px", borderBottom: "1px solid var(--as-line-faint)", alignItems: "center", flexWrap: "wrap" }}>
        <div className="as-input as-input--sm" style={{ width: 220 }}>
          <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
          <input placeholder="actor · target · event…" />
        </div>
        <span className="as-chip as-chip--accent">all · 4,210</span>
        <span className="as-chip">auth</span>
        <span className="as-chip">DDL</span>
        <span className="as-chip">grant</span>
        <span className="as-chip">policy</span>
        <span className="as-chip">model</span>
        <span className="as-chip">embed-api</span>
        <span style={{ flex: 1 }} />
        <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>retention 1 year · Enterprise</span>
      </div>

      <div style={{ flex: 1, overflow: "auto" }}>
        <DataTable
          dense={false}
          cols={["Timestamp", "Actor", "Event", "Target", "Source IP", "Result"]}
          rows={[
            ["14:22:12",  "analyst_ro",      "auth · scram-sha-256",        "—",                            "10.2.4.18",  "ok"],
            ["14:22:08",  "sasha",           "query · q_8a3f12",            "documents",                    "10.0.1.42",  "ok"],
            ["14:18:02",  "system",          "ddl · ALTER TABLE",           "documents.body_embedding_v2",  "—",          "ok"],
            ["14:08:18",  "sasha",           "embed-api · text-3-small",    "embedding model call",         "10.0.1.42",  "ok · 312ms"],
            ["13:58:02",  "ravi",            "grant · INSERT",              "documents to writer",          "10.0.1.21",  "ok"],
            ["13:48:18",  "system",          "model · CREATE",              "cohere/embed-v3@v1",           "—",          "ok"],
            ["13:32:08",  "devon",           "policy · CREATE",             "RLS · sessions.tenant_isolation","10.0.1.99", "ok"],
            ["13:22:18",  "external_dash",   "auth · scram-sha-256",        "—",                            "203.0.113.14","fail · bad password"],
            ["13:22:11",  "external_dash",   "auth · scram-sha-256",        "—",                            "203.0.113.14","fail · bad password"],
            ["12:48:02",  "ravi",            "config · max_connections",    "1000 → 1500",                  "10.0.1.21",  "ok · restart-required queued"],
            ["12:18:12",  "sasha",           "ddl · CREATE INDEX",          "idx_documents_team",            "10.0.1.42",  "ok · 18s"],
            ["11:48:08",  "system",          "compaction",                  "documents L1 → L2",            "—",          "ok"],
          ].map(([ts, a, ev, t, ip, res]) => [
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{ts}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-text-secondary)" }}>{a}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-text-primary)" }}>{ev}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{t}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{ip}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: res.startsWith("fail") ? "var(--as-critical)" : res.includes("queued") ? "var(--as-warn)" : "var(--as-success)" }}>{res}</span>,
          ])}
        />
      </div>
    </ClusterShell>
  );
}
```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens
