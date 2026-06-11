import { forwardRef } from "react";

/**
 * MiniBars — inline SVG vertical bars over a `data` series.
 *
 * Same slot conventions as `Sparkline`. Bars are drawn edge-to-edge
 * with a 1px inset on the viewBox so the bars never touch the SVG
 * boundary. When `data.length === 0` we render an empty SVG slot.
 */
export interface MiniBarsProps {
  data: readonly number[];
  w?: number;
  h?: number;
  color?: string;
  className?: string;
  title?: string;
  /** Gap between bars as a fraction of the bar width (default 0.25). */
  gapRatio?: number;
}

const MiniBars = forwardRef<SVGSVGElement, MiniBarsProps>(function MiniBars(
  {
    data,
    w = 120,
    h = 28,
    color = "var(--as-accent)",
    className,
    title,
    gapRatio = 0.25,
  },
  ref
) {
  if (data.length === 0) {
    return (
      <svg
        ref={ref}
        className={["as-spark", className].filter(Boolean).join(" ")}
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        role="img"
        aria-label={title ?? "Mini bars (empty)"}
      />
    );
  }

  let max = 0;
  for (const v of data) {
    if (v > max) max = v;
  }
  // Avoid divide-by-zero on all-zero data — show flat floor bars.
  const range = max || 1;
  const inset = 1;
  const innerW = w - inset * 2;
  const innerH = h - inset * 2;
  // Total bar + gap width = innerW. Solve for bar width:
  //   barW * n + gapW * (n - 1) = innerW
  //   gapW = barW * gapRatio
  //   barW * (n + (n - 1) * gapRatio) = innerW
  const n = data.length;
  const denom = n + (n - 1) * gapRatio;
  const barW = innerW / denom;
  const gapW = barW * gapRatio;
  const baseline = inset + innerH;

  const bars: React.ReactNode[] = [];
  for (let i = 0; i < n; i += 1) {
    const v = data[i] ?? 0;
    const x = inset + i * (barW + gapW);
    const barH = (v / range) * innerH;
    const y = baseline - barH;
    bars.push(
      <rect
        key={i}
        x={x.toFixed(2)}
        y={y.toFixed(2)}
        width={Math.max(barW, 0.5).toFixed(2)}
        height={Math.max(barH, 0.5).toFixed(2)}
        fill={color}
        stroke="none"
      />
    );
  }

  return (
    <svg
      ref={ref}
      className={["as-spark", className].filter(Boolean).join(" ")}
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      role="img"
      aria-label={title ?? "Mini bars"}
    >
      {bars}
    </svg>
  );
});

export default MiniBars;
