import { forwardRef, type ReactNode } from "react";

/**
 * KPI — bordered card-style key performance indicator.
 *
 * Heavier than the inline `.as-kpi` strip class — this is the
 * top-of-page stat card. Composes label · value · unit · delta,
 * with the delta tinted by `tone`.
 *
 * Pure presentational — no data fetching, no state.
 */
export type KpiTone = "up" | "down" | "neutral";

export interface KPIProps {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  delta?: ReactNode;
  tone?: KpiTone;
  className?: string;
}

const KPI = forwardRef<HTMLDivElement, KPIProps>(function KPI(
  { label, value, unit, delta, tone = "neutral", className },
  ref
) {
  return (
    <div
      ref={ref}
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--as-space-2)",
        padding: "var(--as-space-5) var(--as-space-6)",
        background: "var(--as-surface-1)",
        border: "1px solid var(--as-line)",
        borderRadius: "var(--as-radius-md)",
        minWidth: 0,
      }}
    >
      <span className="as-kpi-label">{label}</span>
      <span className="as-kpi-value">
        {value}
        {unit != null && <span className="as-kpi-unit">{unit}</span>}
      </span>
      {delta != null && (
        <span className={`as-kpi-delta as-kpi-delta--${tone}`}>{delta}</span>
      )}
    </div>
  );
});

export default KPI;
