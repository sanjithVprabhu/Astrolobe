/**
 * W7.7 · Model registry — catalog table (name, provider, dim,
 * distance, local-only, status, used-by, concurrency, added) plus
 * a detail card for the selected model with its used-by columns.
 *
 * Active sidebar id: "model-registry".
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { DataTable, type DataTableColumn } from "@/components/atoms/DataTable";
import { Ico } from "@/components/atoms/Ico";
import { MODELS_MOCK, type ModelEntry } from "@/lib/mock/models";

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
};

const MODEL_COLS: ReadonlyArray<DataTableColumn<ModelEntry>> = [
  {
    key: "name",
    label: "Name",
    width: "260px",
    render: (r) => (
      <span style={{ ...mono, fontSize: 12, color: "var(--as-text-primary)" }}>
        {r.name}
      </span>
    ),
  },
  {
    key: "provider",
    label: "Provider",
    render: (r) => (
      <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
        {r.provider}
      </span>
    ),
  },
  {
    key: "dim",
    label: "Dim",
    align: "right",
    width: "80px",
    render: (r) => (
      <span style={{ ...mono, color: "var(--as-modal-vector)" }}>{r.dim}</span>
    ),
  },
  {
    key: "distance",
    label: "Distance",
    width: "92px",
    render: (r) => <span style={mono}>{r.distance}</span>,
  },
  {
    key: "localOnly",
    label: "Local?",
    align: "right",
    width: "72px",
    render: (r) => (
      <span
        style={{
          ...mono,
          color: r.localOnly
            ? "var(--as-success)"
            : "var(--as-text-tertiary)",
        }}
      >
        {r.localOnly ? "yes" : "no"}
      </span>
    ),
  },
  {
    key: "status",
    label: "Status",
    width: "120px",
    render: (r) => (
      <span
        className={
          r.status === "active" ? "as-chip as-chip--success" : "as-chip"
        }
      >
        <span className="as-chip-dot" />
        {r.status}
      </span>
    ),
  },
  {
    key: "usedBy",
    label: "Used by",
    width: "100px",
    render: (r) => <span style={mono}>{r.usedBy}</span>,
  },
  {
    key: "concurrency",
    label: "Concurrency",
    width: "120px",
    render: (r) => (
      <span style={{ ...mono, color: "var(--as-text-secondary)" }}>
        {r.concurrency}
      </span>
    ),
  },
  {
    key: "added",
    label: "Added",
    width: "110px",
    render: (r) => (
      <span style={{ ...mono, color: "var(--as-text-tertiary)" }}>{r.added}</span>
    ),
  },
];

const DETAIL_CONFIG: ReadonlyArray<readonly [string, string]> = [
  ["Endpoint", "api.openai.com/v1/embeddings"],
  ["API key", "kms://aws/alias/ll-secrets · acme-prod-emb-key-2"],
  ["Dimension", "1536"],
  ["Distance metric", "cosine"],
  ["Local-only flag", "no — columns with local_model_only constraint reject this"],
  ["Concurrency", "32 in-flight"],
  ["Batch size", "96 inputs · 8k tokens cap"],
  ["Rate limit", "16 req/s · 240k tokens/min"],
  ["Timeout", "5 s · 1 retry on transient"],
];

const USED_BY_COLUMNS: ReadonlyArray<string> = [
  "documents.body_embedding",
  "documents.title_embedding",
  "memos.body_embedding",
  "tickets.summary_embedding",
  "contracts.clause_embedding",
  "+ 7 more",
];

export default async function ModelRegistryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  return (
    <ClusterShell
      active="model-registry"
      crumbs={["acme-prod", "Model registry"]}
    >
      {/* PageHeader */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "var(--as-space-5)",
          padding: "var(--as-space-5) var(--as-space-7)",
          borderBottom: "1px solid var(--as-line-faint)",
          minWidth: 0,
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="as-eyebrow">catalog · privileged DDL · spec part XVIII</div>
          <h1
            style={{
              margin: "var(--as-space-1) 0 0",
              fontFamily: "var(--as-font-display)",
              fontSize: 26,
              fontWeight: "var(--as-weight-medium)",
              letterSpacing: "-0.012em",
              lineHeight: "var(--as-leading-snug)",
              color: "var(--as-text-primary)",
            }}
          >
            Model registry
          </h1>
          <p
            style={{
              margin: "var(--as-space-2) 0 0",
              fontSize: "var(--as-text-13)",
              lineHeight: "var(--as-leading-body)",
              color: "var(--as-text-secondary)",
              maxWidth: 760,
            }}
          >
            Models are first-class catalog objects. Adding, deprecating, and rotating them is an audited action — like any DDL.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--as-space-3)", flex: "0 0 auto" }}>
          <button type="button" className="as-btn as-btn--primary as-btn--sm">
            <Ico name="plus" size={13} />
            Add model
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          padding: "16px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-5)",
          minHeight: 0,
        }}
      >
        <DataTable<ModelEntry>
          cols={MODEL_COLS}
          rows={MODELS_MOCK}
          rowKey={(r) => r.name}
          caption="_system.model_registry"
        />

        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">
                Detail · openai/text-3-large@v1
              </h3>
              <p className="as-card-subtitle">
                version history · usage · audit
              </p>
            </div>
          </header>
          <div className="as-card-body">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.2fr 1fr",
                gap: "var(--as-space-5)",
              }}
            >
              <div>
                <div
                  className="as-eyebrow"
                  style={{ marginBottom: "var(--as-space-2)" }}
                >
                  Configuration
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "auto 1fr",
                    columnGap: "var(--as-space-4)",
                    rowGap: "6px",
                    fontSize: 12.5,
                  }}
                >
                  {DETAIL_CONFIG.map(([k, v]) => (
                    <React.Fragment key={k}>
                      <span
                        style={{
                          ...mono,
                          fontSize: 10.5,
                          color: "var(--as-text-tertiary)",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          alignSelf: "baseline",
                        }}
                      >
                        {k}
                      </span>
                      <span
                        style={{
                          ...mono,
                          fontSize: 11.5,
                          color: "var(--as-text-secondary)",
                          minWidth: 0,
                        }}
                      >
                        {v}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
              <div>
                <div
                  className="as-eyebrow"
                  style={{ marginBottom: "var(--as-space-2)" }}
                >
                  Used by · 12 columns
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--as-space-1)",
                  }}
                >
                  {USED_BY_COLUMNS.map((c, i) => {
                    const isMore = i === USED_BY_COLUMNS.length - 1;
                    return (
                      <div
                        key={c}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "var(--as-space-2)",
                          padding: "5px 0",
                          borderBottom: !isMore
                            ? "1px solid var(--as-line-faint)"
                            : 0,
                          fontFamily: "var(--as-font-mono)",
                          fontSize: 11.5,
                          color: isMore
                            ? "var(--as-text-tertiary)"
                            : "var(--as-text-primary)",
                        }}
                      >
                        <Ico name={isMore ? "more" : "files"} size={11} />
                        <span>{c}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </ClusterShell>
  );
}
