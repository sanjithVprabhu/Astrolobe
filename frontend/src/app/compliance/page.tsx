/**
 * 11 · Compliance posture
 *
 * For procurement and security review. The single most compressed
 * audit you can hand a CISO: every framework card at the top, then
 * a control matrix below that maps every control to its LL
 * implementation, the console screen that exposes it, and which
 * version (v1/v2/v3) it ships in.
 */

import { OrgShell } from "@/components/shells/OrgShell";
import { DataTable, Ico, PageHeader } from "@/components/atoms";
import { getCompliance } from "@/lib/mock";

export default function CompliancePage() {
  const { frameworks, controls } = getCompliance();

  return (
    <OrgShell active="compliance" crumbs={["acme", "Compliance posture"]}>
      <PageHeader
        eyebrow="for procurement & security review"
        title="Compliance posture"
        sub="Every framework. Every control. Mapped to the LL subsystem that implements it and the console screen that exposes it."
        right={
          <>
            <button className="as-btn as-btn--ghost as-btn--sm">
              <Ico name="download" size={13} /> Security overview · PDF
            </button>
            <button className="as-btn as-btn--secondary as-btn--sm">
              Upload BAA
            </button>
          </>
        }
      />

      <div
        style={{
          flex: 1,
          padding: "16px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 12,
          }}
        >
          {frameworks.map((f) => (
            <div
              key={f.framework}
              style={{
                padding: "14px 16px",
                border: "1px solid var(--as-line)",
                borderRadius: "var(--as-radius-md)",
                background: "var(--as-surface-1)",
              }}
            >
              <div className="as-eyebrow" style={{ marginBottom: 6 }}>
                {f.standard}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--as-font-display)",
                    fontSize: 18,
                    fontWeight: 500,
                  }}
                >
                  {f.framework}
                </span>
                <span className={`as-chip as-chip--${f.tone}`}>
                  <span className="as-chip-dot" /> {f.label}
                </span>
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--as-text-secondary)",
                  marginTop: 8,
                  lineHeight: 1.5,
                }}
              >
                {f.body}
              </div>
            </div>
          ))}
        </div>

        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Control matrix</h3>
              <div className="as-card-subtitle">
                control → LL feature → console screen → status
              </div>
            </div>
          </header>
          <div style={{ padding: "0 0 4px" }}>
            <DataTable
              cols={[
                { key: "control", label: "Control", width: "minmax(220px, 1.6fr)" },
                { key: "impl", label: "Implementation", width: "minmax(240px, 1.8fr)" },
                { key: "screen", label: "Screen", width: "minmax(180px, 1.4fr)" },
                { key: "v1", label: "v1", width: "60px" },
                { key: "v2", label: "v2", width: "120px" },
                { key: "v3", label: "v3", width: "120px" },
              ]}
              rows={controls.map((c) => ({
                control: (
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      color: "var(--as-text-primary)",
                    }}
                  >
                    {c.control}
                  </span>
                ),
                impl: (
                  <span style={{ fontSize: 12 }}>{c.implementation}</span>
                ),
                screen: (
                  <span style={{ fontSize: 12 }}>{c.screen}</span>
                ),
                v1: <VersionCell value={c.v1} />,
                v2: <VersionCell value={c.v2} />,
                v3: <VersionCell value={c.v3} />,
              }))}
            />
          </div>
        </section>
      </div>
    </OrgShell>
  );
}

/**
 * A single v1/v2/v3 cell. Renders `✓` in success color, `—` in
 * tertiary, and any descriptive text (e.g. `hash-chained`,
 * `per-tenant key`) in secondary.
 */
function VersionCell({ value }: { value: string }) {
  const color =
    value === "✓"
      ? "var(--as-success)"
      : value === "—"
        ? "var(--as-text-tertiary)"
        : "var(--as-text-secondary)";

  return (
    <span
      style={{
        fontFamily: "var(--as-font-mono)",
        color,
        fontSize: 11,
      }}
    >
      {value}
    </span>
  );
}
