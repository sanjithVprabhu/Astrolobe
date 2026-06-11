import type { Ref } from "react";

/**
 * Mark — the brand mark / astrolabe glyph.
 *
 * Three looks, all using `var(--as-accent)` so they pick up the
 * current theme's brass:
 *
 *   - **default** — solid brass dot, 14px (the inline brand glyph).
 *   - **ring**    — solid core + one or two concentric *dashed* rings
 *                   (the "astrolabe" wordmark fallback, §8 of
 *                   components.md).
 *   - **hollow**  — punch a hole in the core (a brass ring instead of
 *                   a filled dot — the "north star" feel).
 *
 * The component is sized in a square bounding box; pass `size` to
 * override the default 14px. Stroke widths are derived from `size`
 * so the proportions stay consistent at every scale.
 */
export interface MarkProps {
  /** Bounding-box size in pixels. Default 14 (matches `.as-mark`). */
  size?: number;
  /** Add the concentric dashed ring(s) (the astrolabe wordmark). */
  ring?: boolean;
  /** Punch a hole in the center (the "north star" feel). */
  hollow?: boolean;
  className?: string;
  title?: string;
  ref?: Ref<SVGSVGElement>;
}

/**
 * Render the brand mark.
 *
 * The SVG is 24×24 viewBox-agnostic geometry internally; we scale the
 * whole thing to `size`. That keeps proportions consistent (the
 * dashed ring's stroke-dasharray is in viewBox units, not pixels).
 */
export function Mark({
  size = 14,
  ring = false,
  hollow = false,
  className,
  title = "Astrolobe",
  ref,
}: MarkProps): React.ReactElement {
  // viewBox-space dimensions, normalized so the "default" 14px size
  // shows a ~6px brass core (matching the CSS .as-mark visual).
  const vb = 24; // internal coordinate system
  const cx = vb / 2;
  const cy = vb / 2;
  const coreR = hollow ? 5 : 5;
  const coreStroke = hollow ? 2.5 : 0;
  const ringOuterR = 11;
  const ringInnerR = 8;
  const stroke = 1.4;
  const dash = "1.4 2.4";

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 0 ${vb} ${vb}`}
      width={size}
      height={size}
      role="img"
      aria-label={title}
      style={{ display: "inline-block", flex: "0 0 auto", verticalAlign: "middle" }}
    >
      {ring && (
        <>
          {/* outer dashed ring */}
          <circle
            cx={cx}
            cy={cy}
            r={ringOuterR}
            fill="none"
            stroke="var(--as-accent)"
            strokeOpacity={0.55}
            strokeWidth={stroke}
            strokeDasharray={dash}
            strokeLinecap="round"
          />
          {/* inner dashed ring (the second concentric ring) */}
          <circle
            cx={cx}
            cy={cy}
            r={ringInnerR}
            fill="none"
            stroke="var(--as-accent)"
            strokeOpacity={0.4}
            strokeWidth={stroke * 0.85}
            strokeDasharray={dash}
            strokeLinecap="round"
          />
        </>
      )}
      {/* the core: solid brass dot, or a hollow brass ring */}
      <circle
        cx={cx}
        cy={cy}
        r={coreR}
        fill={hollow ? "transparent" : "var(--as-accent)"}
        stroke={hollow ? "var(--as-accent)" : "none"}
        strokeWidth={hollow ? coreStroke : 0}
      />
    </svg>
  );
}

export default Mark;
