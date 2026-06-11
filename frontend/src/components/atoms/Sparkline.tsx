import { forwardRef } from "react";

/**
 * Sparkline — inline SVG polyline over a `data` series.
 *
 * 28px-tall by default, with a `viewBox` of `0 0 {w} {h}` so callers
 * pass `w`/`h` to control the slot. The polyline is normalized to fit
 * the viewBox (min → bottom, max → top), with 1px inset on every edge
 * so the line never clips.
 *
 * Stroke color defaults to `var(--as-accent)`; pass a CSS color string
 * to override (any `var(--as-*)` token works, or `currentColor`).
 */
export interface SparklineProps {
  data: readonly number[];
  w?: number;
  h?: number;
  color?: string;
  className?: string;
  title?: string;
}

const Sparkline = forwardRef<SVGSVGElement, SparklineProps>(function Sparkline(
  { data, w = 120, h = 28, color = "var(--as-accent)", className, title },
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
        aria-label={title ?? "Sparkline (empty)"}
      />
    );
  }

  // Single point — render a small dot at the vertical center.
  if (data.length === 1) {
    const cy = h / 2;
    return (
      <svg
        ref={ref}
        className={["as-spark", className].filter(Boolean).join(" ")}
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        role="img"
        aria-label={title ?? "Sparkline"}
      >
        <circle cx={w / 2} cy={cy} r={1.6} fill={color} stroke="none" />
      </svg>
    );
  }

  // Normalize data to the viewBox with 1px inset.
  let min = Infinity;
  let max = -Infinity;
  for (const v of data) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  // Avoid divide-by-zero on flat data.
  const range = max - min || 1;
  const inset = 1;
  const innerW = w - inset * 2;
  const innerH = h - inset * 2;
  const stepX = innerW / (data.length - 1);

  const points: string[] = [];
  for (let i = 0; i < data.length; i += 1) {
    const v = data[i] ?? 0;
    const x = inset + stepX * i;
    const y = inset + innerH - ((v - min) / range) * innerH;
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return (
    <svg
      ref={ref}
      className={["as-spark", className].filter(Boolean).join(" ")}
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      role="img"
      aria-label={title ?? "Sparkline"}
    >
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
});

export default Sparkline;
