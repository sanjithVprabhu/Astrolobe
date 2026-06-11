/**
 * 07 · Create cluster — review step (step 7 of 7)
 *
 * Three columns:
 *   1. Step rail (200px) — seven steps, the first six are done and
 *      marked with the success check, the seventh (Review) is active.
 *   2. Body — review groups (Identity, Region, Compute, Network,
 *      Admin, Backup), each row of "label / value / edit".
 *   3. Sticky cost preview rail (340px) — a per-line cost breakdown
 *      and the launch button.
 *
 * Below the review groups a dashed warn panel lists what's *not*
 * included (replication, BYOK, BYOB — all v2) so the trade-offs
 * stay honest.
 *
 * `live={false}` is passed to `OrgShell` so the topbar doesn't show
 * a "live" pulse chip while we're on a setup flow that isn't yet
 * attached to a running cluster.
 */

import { OrgShell } from "@/components/shells/OrgShell";
import { Ico } from "@/components/atoms";

const STEPS = [
  "Identity",
  "Region",
  "Compute & storage",
  "Network",
  "Admin",
  "Backup",
  "Review",
] as const;

const REVIEW_GROUPS: ReadonlyArray<
  readonly [string, readonly (readonly [string, string])[]]
> = [
  [
    "Identity",
    [
      ["Name", "acme-eu-prod-2"],
      ["Environment", "production · destructive actions gated"],
      ["Tags", "team:platform · region:eu"],
    ],
  ],
  [
    "Region",
    [
      ["Cloud", "AWS"],
      ["Region", "eu-west-1 (Ireland)"],
      ["AZ", "euw1-az1 · single-node (v1)"],
    ],
  ],
  [
    "Compute",
    [
      ["Shape", "Prod-M · 16 vCPU · 64 GB"],
      ["WAL disk", "100 GB local NVMe"],
      ["Data disk", "2 TB io2 · 16k IOPS"],
    ],
  ],
  [
    "Network",
    [
      ["Exposure", "Private — PrivateLink · vpc-0a4f81"],
      ["IP allowlist", "—"],
      ["TLS", "managed · auto-rotate 90d"],
    ],
  ],
  [
    "Admin",
    [
      ["LL superuser", "ops@acme.io"],
      ["API key", "shown once on launch · 256 bits"],
      ["Auth", "password + SCRAM-SHA-256 over wire"],
    ],
  ],
  [
    "Backup",
    [
      ["Schedule", "daily 02:00 IST · 30d retention"],
      ["PITR", "7d WAL retention"],
      ["Destination", "managed S3-equivalent · BYOB v2"],
    ],
  ],
] as const;

const COST_LINES: ReadonlyArray<readonly [string, string]> = [
  ["Compute", "$840"],
  ["Storage io2 · 2 TB", "$310"],
  ["WAL NVMe · 100 GB", "$22"],
  ["Backup retention", "$108"],
  ["Egress (forecast)", "$60"],
] as const;

export default function CreateClusterReviewPage() {
  return (
    <OrgShell active="clusters" crumbs={["acme", "Clusters", "Create"]} live={false}>
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "200px 1fr 340px",
          minHeight: 0,
        }}
      >
        {/* Step rail */}
        <aside
          style={{
            borderRight: "1px solid var(--as-line)",
            padding: "22px 18px",
          }}
        >
          <div className="as-eyebrow" style={{ marginBottom: 10 }}>
            Create cluster
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {STEPS.map((s, i) => {
              const done = i < STEPS.length - 1;
              const active = i === STEPS.length - 1;
              return (
                <div
                  key={s}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 8px",
                    fontSize: 12.5,
                    color: active
                      ? "var(--as-text-primary)"
                      : "var(--as-text-tertiary)",
                  }}
                >
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "var(--as-radius-full)",
                      border: `1px solid ${
                        active
                          ? "var(--as-accent)"
                          : done
                            ? "var(--as-success)"
                            : "var(--as-line-strong)"
                      }`,
                      color: done
                        ? "var(--as-success)"
                        : active
                          ? "var(--as-accent)"
                          : "var(--as-text-tertiary)",
                      background: done
                        ? "color-mix(in srgb, var(--as-success) 10%, transparent)"
                        : active
                          ? "var(--as-accent-soft)"
                          : "transparent",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 10,
                      fontFamily: "var(--as-font-mono)",
                    }}
                  >
                    {done ? <Ico name="check" size={10} /> : i + 1}
                  </span>
                  {s}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Body */}
        <section
          style={{
            padding: "24px 32px",
            overflow: "auto",
          }}
        >
          <div className="as-eyebrow">Step 7 of 7</div>
          <h1
            style={{
              margin: "4px 0 16px",
              fontFamily: "var(--as-font-display)",
              fontSize: 28,
              fontWeight: 500,
              letterSpacing: "-0.018em",
            }}
          >
            Review & launch.
          </h1>

          {REVIEW_GROUPS.map(([sec, rows]) => (
            <div key={sec} style={{ marginBottom: 18 }}>
              <div
                className="as-eyebrow"
                style={{
                  marginBottom: 8,
                  color: "var(--as-text-tertiary)",
                }}
              >
                {sec}
              </div>
              <div
                style={{
                  border: "1px solid var(--as-line)",
                  borderRadius: "var(--as-radius-md)",
                  background: "var(--as-surface-1)",
                  overflow: "hidden",
                }}
              >
                {rows.map(([k, v], i) => (
                  <div
                    key={k}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "140px 1fr auto",
                      gap: 12,
                      padding: "10px 16px",
                      borderBottom:
                        i < rows.length - 1
                          ? "1px solid var(--as-line-faint)"
                          : 0,
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--as-font-mono)",
                        fontSize: 11,
                        color: "var(--as-text-tertiary)",
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                      }}
                    >
                      {k}
                    </span>
                    <span
                      style={{
                        fontSize: 13,
                        color: "var(--as-text-primary)",
                      }}
                    >
                      {v}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        color: "var(--as-text-tertiary)",
                        cursor: "pointer",
                      }}
                    >
                      edit
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Not included */}
          <div
            style={{
              marginTop: 22,
              padding: "14px 16px",
              border: "1px dashed var(--as-warn)",
              borderRadius: "var(--as-radius-md)",
              background:
                "color-mix(in srgb, var(--as-warn) 6%, transparent)",
            }}
          >
            <div
              className="as-eyebrow"
              style={{
                color: "var(--as-warn)",
                marginBottom: 8,
              }}
            >
              Not included
            </div>
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                color: "var(--as-text-secondary)",
                fontSize: 12.5,
                lineHeight: 1.7,
              }}
            >
              <li>
                Replication & read replicas —{" "}
                <span style={{ color: "var(--as-text-primary)" }}>v2</span>.
                This cluster is single-node.
              </li>
              <li>
                Application-level encryption at rest —{" "}
                <span style={{ color: "var(--as-text-primary)" }}>v2</span>.
                Volumes are encrypted via the storage layer.
              </li>
              <li>
                BYO backup bucket —{" "}
                <span style={{ color: "var(--as-text-primary)" }}>v2</span>.
                We&apos;ll use the managed bucket meanwhile.
              </li>
            </ul>
          </div>
        </section>

        {/* Sticky cost rail */}
        <aside
          style={{
            borderLeft: "1px solid var(--as-line)",
            padding: "24px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div className="as-eyebrow">Cost preview</div>
          <div>
            <div
              style={{
                fontFamily: "var(--as-font-display)",
                fontSize: 36,
                fontWeight: 500,
                letterSpacing: "-0.012em",
              }}
            >
              $1,340
            </div>
            <div
              style={{
                fontFamily: "var(--as-font-mono)",
                fontSize: 11,
                color: "var(--as-text-tertiary)",
              }}
            >
              per month · est. ± 5%
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: 12,
              color: "var(--as-text-secondary)",
            }}
          >
            {COST_LINES.map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "5px 0",
                  borderBottom: "1px solid var(--as-line-faint)",
                }}
              >
                <span>{k}</span>
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    color: "var(--as-text-primary)",
                  }}
                >
                  {v}
                </span>
              </div>
            ))}
          </div>
          <div style={{ flex: 1 }} />
          <div
            style={{
              fontSize: 11,
              color: "var(--as-text-tertiary)",
              lineHeight: 1.5,
            }}
          >
            Provisioning{" "}
            <span style={{ color: "var(--as-text-secondary)" }}>2–5 min</span>.
            We&apos;ll show your API key once.
          </div>
          <button
            className="as-btn as-btn--primary as-btn--lg"
            style={{ width: "100%" }}
          >
            Launch cluster <Ico name="arrow_r" size={14} />
          </button>
          <button
            className="as-btn as-btn--ghost as-btn--sm"
            style={{ width: "100%" }}
          >
            Save draft
          </button>
        </aside>
      </div>
    </OrgShell>
  );
}
