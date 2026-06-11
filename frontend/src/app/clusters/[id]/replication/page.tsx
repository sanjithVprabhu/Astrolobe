/**
 * W8.2 · Replication (v2 roadmap)
 *
 * The honest v2 stub. Left side: a display headline with the editorial
 * italic clause, the "What v2 delivers" bullets, and the early-access
 * CTA. Right side: a dimmed mock topology — one primary fanning out
 * to three replicas (sync · async · cross-region async).
 *
 * Active sidebar id: "replication".
 * Server Component — no client state.
 */

import { ClusterShell } from "@/components/shells/ClusterShell";
import { Ico } from "@/components/atoms";

const REPLICAS: ReadonlyArray<readonly [string, string, string, string]> = [
  ["replica-1",   "az2",       "lag 0 ms · 0 byte", "sync"],
  ["replica-2",   "az3",       "lag 22 ms · 4 MB",  "async"],
  ["replica-eu",  "eu-west-1", "lag 142 ms · 18 MB","async"],
];

export default async function ReplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  await params;

  return (
    <ClusterShell
      active="replication"
      crumbs={["acme-prod", "Replication · v2"]}
      live={false}
    >
      <div
        style={{
          flex: 1,
          padding: "32px 48px",
          overflow: "auto",
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr",
          gap: 32,
        }}
      >
        <div>
          <div
            className="as-eyebrow"
            style={{ color: "var(--as-warn)" }}
          >
            Roadmap · v2
          </div>
          <h1
            style={{
              margin: "8px 0 14px",
              fontFamily: "var(--as-font-display)",
              fontSize: 36,
              fontWeight: "var(--as-weight-medium)",
              letterSpacing: "-0.022em",
              lineHeight: 1.12,
              color: "var(--as-text-primary)",
            }}
          >
            Read replicas arrive in v2.{" "}
            <em
              className="as-italic"
              style={{
                fontWeight: "var(--as-weight-regular)",
                color: "var(--as-text-secondary)",
              }}
            >
              your single node is honest meanwhile.
            </em>
          </h1>
          <p
            style={{
              margin: "0 0 18px",
              color: "var(--as-text-secondary)",
              fontSize: 14,
              lineHeight: 1.6,
              maxWidth: 540,
            }}
          >
            v1 is single-node by design — we&apos;d rather ship a small,
            correct surface than fake replication. v2 adds WAL streaming
            with sync, async, and quorum modes, plus lease-based fencing
            so the planner knows which replica is fresh.
          </p>

          <div
            className="as-eyebrow"
            style={{ marginTop: 22, marginBottom: 10 }}
          >
            What v2 delivers
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: 18,
              fontSize: 13,
              color: "var(--as-text-primary)",
              lineHeight: 1.8,
            }}
          >
            <li>Add/remove replicas with a topology view</li>
            <li>Per-replica lag in LSN delta, surfaced on this screen</li>
            <li>Read routing: read-after-write LSN target vs stale-okay</li>
            <li>Manual &amp; coordinator-driven failover</li>
            <li>etcd coordinator status &amp; lease visualization</li>
          </ul>

          <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
            <button type="button" className="as-btn as-btn--primary as-btn--sm">
              Request v2 early access
              <Ico name="arrow_r" size={13} />
            </button>
            <button type="button" className="as-btn as-btn--ghost as-btn--sm">
              Read the design doc
            </button>
          </div>
        </div>

        {/* Mock topology — disabled */}
        <div
          style={{
            padding: 24,
            border: "1px dashed var(--as-line-strong)",
            borderRadius: "var(--as-radius-md)",
            background: "var(--as-surface-2)",
            opacity: 0.7,
            position: "relative",
          }}
        >
          <div
            className="as-eyebrow"
            style={{ marginBottom: 10 }}
          >
            Preview · not interactive
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 24,
              padding: "16px 0",
            }}
          >
            <div
              style={{
                padding: "10px 14px",
                border: "1px solid var(--as-accent)",
                borderRadius: "var(--as-radius-md)",
                background:
                  "color-mix(in srgb, var(--as-accent) 14%, transparent)",
                fontFamily: "var(--as-font-mono)",
                fontSize: 12,
                minWidth: 220,
                textAlign: "center",
              }}
            >
              <div>acme-prod · primary</div>
              <div
                style={{
                  fontSize: 10,
                  color: "var(--as-text-tertiary)",
                  marginTop: 2,
                }}
              >
                lsn 0x7F4B91A2 · us-west-2 az1
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: 16,
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              {REPLICAS.map(([name, az, lag, mode]) => (
                <div
                  key={name}
                  style={{
                    padding: "10px 14px",
                    border: "1px solid var(--as-line)",
                    borderRadius: "var(--as-radius-md)",
                    background: "var(--as-surface-1)",
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 11,
                    minWidth: 160,
                    textAlign: "center",
                  }}
                >
                  <div>
                    {name} · {mode}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--as-text-tertiary)",
                      marginTop: 2,
                    }}
                  >
                    {az}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--as-text-secondary)",
                      marginTop: 4,
                    }}
                  >
                    {lag}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}
