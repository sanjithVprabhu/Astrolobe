/**
 * W7.2 · Slow query detail — two columns:
 *   Left  (1.5fr) — full text + parameter values + telemetry table
 *   Right (1fr)  — auto-diagnosis + system state + recommended fix
 *
 * The `active` sidebar id is "slow-queries" (matches the ClusterShell
 * nav item); the crumb trail includes the query hash for the
 * Topbar breadcrumb.
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { Ico } from "@/components/atoms/Ico";

interface ParamRow {
  readonly key: string;
  readonly value: string;
  readonly masked?: boolean;
}

const PARAMS: readonly ParamRow[] = [
  { key: "$1", value: "'exposure netting' · text" },
  { key: "$2", value: "'oai/text-3-large@v1' · model ref" },
  { key: "$3", value: "'30 days' · interval" },
  { key: "$4", value: "*** · masked (column-grant on users.team)", masked: true },
];

interface TelemetryRow {
  readonly key: string;
  readonly value: string;
  readonly warn?: boolean;
}

const TELEMETRY: readonly TelemetryRow[] = [
  { key: "planning time", value: "1.4 ms" },
  { key: "execution time", value: "2.41 s", warn: true },
  { key: "rows examined", value: "412,840" },
  { key: "rows returned", value: "10" },
  { key: "rows MVCC-filtered", value: "1,902" },
  { key: "peak memory", value: "248 MB" },
  { key: "spill bytes", value: "82 MB" },
  { key: "buffer pool hits / misses", value: "82% / 18%" },
  { key: "files scanned / pruned", value: "12 / 8" },
  { key: "vector dist computations", value: "1.42 M" },
  { key: "text posting decode bytes", value: "8.4 MB" },
  { key: "graph edges traversed", value: "1,410" },
  { key: "embedding cache hits", value: "0%" },
  { key: "embedding API calls / latency", value: "1 · 1,840 ms ⚠", warn: true },
];

const SYSTEM_STATE: ReadonlyArray<readonly [string, string]> = [
  ["CPU", "62% (3 cores saturated)"],
  ["Memory pressure", "moderate"],
  ["Concurrent queries", "31"],
  ["Compactions running", "1 · L1 → L2"],
  ["Embedding queue", "12 pending"],
];

const FULL_QUERY = `WITH ranked AS (
  SELECT id, body <-> EMBED($1, $2) AS dist,
         ts_rank(body, $1) AS fts, author_node
  FROM documents
  WHERE created_at > now() - interval $3
)
SELECT r.id, d.title, r.dist, r.fts, a.team
FROM ranked r
JOIN documents d ON d.id = r.id
JOIN PATH (d -[author]-> a) ON a.id = r.author_node
WHERE a.team = $4
ORDER BY r.dist ASC
LIMIT 10;`;

// ---------------------------------------------------------------------
// Local Card / Section helpers (no atom component ships; mirror the
// spec's "Card" / "Card2" patterns with the as-card class).
// ---------------------------------------------------------------------

function Card({
  title,
  subtitle,
  children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <section className="as-card">
      <header className="as-card-head">
        <div style={{ minWidth: 0 }}>
          <h3 className="as-card-title">{title}</h3>
          {subtitle != null && <p className="as-card-subtitle">{subtitle}</p>}
        </div>
      </header>
      <div className="as-card-body">{children}</div>
    </section>
  );
}

const cellRow: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: "var(--as-space-4)",
  padding: "5px 0",
  borderBottom: "1px solid var(--as-line-faint)",
};

const cellKey: React.CSSProperties = {
  color: "var(--as-text-tertiary)",
  fontSize: 12,
};

const cellVal: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11.5,
  color: "var(--as-text-primary)",
  fontVariantNumeric: "tabular-nums",
};

export default async function SlowQueryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  return (
    <ClusterShell
      active="slow-queries"
      crumbs={["acme-prod", "Slow queries", "q_8a3f12 · 2.41 s"]}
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
          <div className="as-eyebrow">threshold 1s · 142 slow queries · last 24h</div>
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
            Slow query · q_8a3f12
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
            Detail view from the slow-query log. Plan, parameter values (PII-masked), system state at execution, telemetry.
          </p>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--as-space-3)",
            flex: "0 0 auto",
          }}
        >
          <button type="button" className="as-btn as-btn--ghost as-btn--sm">
            <Ico name="ext" size={13} />
            Open in workbench
          </button>
          <button type="button" className="as-btn as-btn--secondary as-btn--sm">
            <Ico name="download" size={13} />
            JSON lines
          </button>
        </div>
      </div>

      {/* Two columns */}
      <div
        className="as-detail-grid"
        style={{
          flex: 1,
          padding: "var(--as-space-5) var(--as-space-7) var(--as-space-7)",
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        {/* LEFT — full text + telemetry */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--as-space-5)",
            minWidth: 0,
            overflow: "auto",
          }}
        >
          <Card
            title="Full text"
            subtitle="0x7F4B91 · 2026-11-09 14:22:08 UTC · user sasha · db orders-prod"
          >
            <div className="as-block-code" style={{ padding: "12px 14px", fontSize: 12, lineHeight: 1.55 }}>
              <pre style={{ margin: 0 }}>{FULL_QUERY}</pre>
            </div>
            <div
              style={{
                marginTop: "var(--as-space-4)",
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "var(--as-space-2)",
              }}
            >
              {PARAMS.map((p) => (
                <div
                  key={p.key}
                  style={{
                    display: "flex",
                    gap: "var(--as-space-3)",
                    padding: "6px 8px",
                    border: "1px solid var(--as-line-faint)",
                    borderRadius: "var(--as-radius-xs)",
                    background: "var(--as-surface-2)",
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 11,
                    color: p.masked
                      ? "var(--as-text-secondary)"
                      : "var(--as-text-secondary)",
                  }}
                >
                  <span style={{ color: "var(--as-text-tertiary)" }}>{p.key}</span>
                  <span style={{ color: p.masked ? "var(--as-warn)" : "var(--as-text-secondary)" }}>
                    {p.value}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Telemetry" subtitle="per-query record · _system.recent_queries">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                columnGap: "var(--as-space-5)",
              }}
            >
              {TELEMETRY.map((t) => (
                <div key={t.key} style={cellRow}>
                  <span style={cellKey}>{t.key}</span>
                  <span
                    style={{
                      ...cellVal,
                      color: t.warn ? "var(--as-warn)" : "var(--as-text-primary)",
                    }}
                  >
                    {t.value}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* RIGHT — diagnosis + system state + recommended fix */}
        <aside
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--as-space-5)",
            minWidth: 0,
            overflow: "auto",
          }}
        >
          <Card title="Why was this slow?" subtitle="auto-diagnosis from plan + telemetry">
            <ol
              style={{
                margin: 0,
                paddingLeft: 18,
                color: "var(--as-text-primary)",
                fontSize: 12.5,
                lineHeight: 1.7,
              }}
            >
              <li>
                <span style={{ color: "var(--as-warn)" }}>Cold embedding cache</span>{" "}
                — one synchronous{" "}
                <code style={{ fontFamily: "var(--as-font-mono)" }}>EMBED()</code> call took 1,840 ms. Total query was 2,410 ms.
              </li>
              <li>
                <span style={{ color: "var(--as-warn)" }}>Spill</span> — sort needed 82 MB on disk. Bumping{" "}
                <code style={{ fontFamily: "var(--as-font-mono)" }}>work_mem</code> from 256→512 MB would keep it in RAM.
              </li>
              <li>HNSW search itself was fine: 488 candidates, 22 ms, recall 0.97.</li>
            </ol>
          </Card>

          <Card title="System state · 14:22:08">
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--as-space-1)",
              }}
            >
              {SYSTEM_STATE.map(([k, v]) => (
                <div key={k} style={cellRow}>
                  <span style={cellKey}>{k}</span>
                  <span style={cellVal}>{v}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Recommended fix">
            <p
              style={{
                margin: 0,
                fontSize: 12.5,
                color: "var(--as-text-secondary)",
                lineHeight: 1.55,
              }}
            >
              Embed the query once at the application edge and pass the vector — or warm the cache with a recent query. The embedding API hop is half of this query&apos;s runtime.
            </p>
            <button
              type="button"
              className="as-btn as-btn--primary as-btn--sm"
              style={{ marginTop: "var(--as-space-4)" }}
            >
              Open embedding cache stats →
            </button>
          </Card>
        </aside>
      </div>
    </ClusterShell>
  );
}
