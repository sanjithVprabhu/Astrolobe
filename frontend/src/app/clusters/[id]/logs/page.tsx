/**
 * W7.4 · Logs viewer — stream switcher + level + component filter
 * on the left, monospace log stream on the right.
 *
 * Active sidebar id: "logs".
 */

import * as React from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";
import { Ico } from "@/components/atoms/Ico";
import { LOGS_MOCK, type LogEntry, type LogLevel } from "@/lib/mock/logs";

const STREAMS: ReadonlyArray<readonly [string, boolean]> = [
  ["server", true],
  ["slow query", false],
  ["audit", false],
];

const LEVELS: readonly LogLevel[] = ["trace", "debug", "info", "warn", "error"];

const COMPONENTS: readonly string[] = [
  "planner",
  "executor",
  "wal",
  "compactor",
  "embed-worker",
  "wire-grpc",
  "wire-pg",
];

function levelColor(level: LogLevel): string {
  if (level === "warn") return "var(--as-warn)";
  if (level === "error") return "var(--as-critical)";
  return "var(--as-modal-relational)";
}

const RAIL_EYEBROW: React.CSSProperties = {
  padding: "0 8px 8px",
  color: "var(--as-text-tertiary)",
};

const RAIL_EYEBROW_SPACED: React.CSSProperties = {
  padding: "16px 8px 6px",
  color: "var(--as-text-tertiary)",
};

export default async function LogsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;
  return (
    <ClusterShell active="logs" crumbs={["acme-prod", "Logs", "server · live"]}>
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
          <div className="as-eyebrow">server · slow query · audit · 3 streams</div>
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
            Logs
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
            Tail and search. Live by default. For long-term retention, ship to Vector / Fluent Bit / Filebeat — log shipping is not LL&apos;s job.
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
          <span className="as-chip as-chip--accent" aria-label="Live">
            <span className="as-pulse" aria-hidden="true" />
            live
          </span>
          <button type="button" className="as-btn as-btn--ghost as-btn--sm">
            <Ico name="pause" size={13} />
            Pause
          </button>
          <button type="button" className="as-btn as-btn--secondary as-btn--sm">
            Log shipping →
          </button>
        </div>
      </div>

      {/* Body — left rail + log stream */}
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "200px 1fr",
          minHeight: 0,
        }}
      >
        <aside
          aria-label="Log filters"
          style={{
            borderRight: "1px solid var(--as-line)",
            padding: "14px 12px",
            overflow: "auto",
            background: "var(--as-bg)",
          }}
        >
          <div className="as-eyebrow" style={RAIL_EYEBROW}>
            Stream
          </div>
          {STREAMS.map(([name, active]) => (
            <div
              key={name}
              style={{
                padding: "7px 10px",
                fontSize: 12.5,
                borderRadius: "var(--as-radius-sm)",
                background: active ? "var(--as-surface-2)" : "transparent",
                color: active ? "var(--as-text-primary)" : "var(--as-text-secondary)",
                cursor: "default",
              }}
            >
              {name}
            </div>
          ))}

          <div className="as-eyebrow" style={RAIL_EYEBROW_SPACED}>
            Level
          </div>
          {LEVELS.map((l, i) => (
            <label
              key={l}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-2)",
                padding: "5px 10px",
                fontSize: 12,
                cursor: "default",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  border: "1.5px solid var(--as-line-strong)",
                  borderRadius: 2,
                  background: i > 1 ? "var(--as-accent)" : "transparent",
                  flex: "0 0 auto",
                }}
              />
              <span
                style={{
                  color: i > 1 ? "var(--as-text-primary)" : "var(--as-text-tertiary)",
                }}
              >
                {l}
              </span>
            </label>
          ))}

          <div className="as-eyebrow" style={RAIL_EYEBROW_SPACED}>
            Component
          </div>
          {COMPONENTS.map((c) => (
            <label
              key={c}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-2)",
                padding: "5px 10px",
                fontSize: 12,
                color: "var(--as-text-secondary)",
                cursor: "default",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  border: "1.5px solid var(--as-line-strong)",
                  borderRadius: 2,
                  background: "var(--as-accent)",
                  flex: "0 0 auto",
                }}
              />
              <span>{c}</span>
            </label>
          ))}
        </aside>

        <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div
            style={{
              display: "flex",
              gap: "var(--as-space-2)",
              padding: "10px 28px",
              borderBottom: "1px solid var(--as-line-faint)",
            }}
          >
            <div className="as-input as-input--sm" style={{ flex: 1 }}>
              <span style={{ color: "var(--as-text-tertiary)" }}>
                <Ico name="search" size={13} />
              </span>
              <input placeholder="free text · component:planner · level≥warn" readOnly />
            </div>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              JSON view
            </button>
          </div>

          <div
            className="as-block-code"
            style={{
              flex: 1,
              borderRadius: 0,
              border: 0,
              borderTop: "1px solid var(--as-code-border)",
              padding: "10px 18px",
              fontSize: 11.5,
              lineHeight: 1.6,
              overflow: "auto",
            }}
          >
            {LOGS_MOCK.map((e: LogEntry, i) => (
              <div key={i} style={{ whiteSpace: "pre" }}>
                <span style={{ color: "var(--as-text-tertiary)" }}>{e.timestamp} </span>
                <span style={{ color: levelColor(e.level) }}>
                  {e.level.padEnd(5)}
                </span>
                <span style={{ color: "var(--as-modal-graph)" }}>
                  {"  "}
                  {e.component.padEnd(12)}
                </span>
                <span> {e.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}
