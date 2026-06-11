import { forwardRef, type CSSProperties } from "react";

/**
 * Skeleton — a loading placeholder rendered as a surface-2 block
 * with a shimmer overlay (the `as-shimmer` keyframe drives a
 * surface-3 gradient sweep across the element).
 *
 * Use inside data-loading contexts (rows in a DataTable, KPI cards
 * before the first fetch resolves, etc.). Defaults to 100% width ×
 * 1em height, which approximates a single line of body text — pair
 * it with `width="60%"` for short labels and `height={36}` for
 * button- or input-shaped slots.
 *
 * `rounded` switches from the default sharp-ish radius to a pill —
 * use it for avatars, chips, and circular placeholders.
 *
 * `aria-hidden="true"` by default (the parent screen should provide
 * its own loading announcement via a live region or status text).
 */
export interface SkeletonProps {
  /** Width — number → px, string → raw CSS. Defaults to 100%. */
  width?: string | number;
  /** Height — number → px, string → raw CSS. Defaults to 1em. */
  height?: string | number;
  /** Use a pill (radius-full) radius instead of the default sharp. */
  rounded?: boolean;
  /** Optional class merged onto the root element. */
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
}

function toDim(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { width, height, rounded = false, className },
  ref
) {
  const style: CSSProperties = {
    width: toDim(width) ?? "100%",
    height: toDim(height) ?? "1em",
    borderRadius: rounded ? "var(--as-radius-full)" : "var(--as-radius-sm)",
  };

  return (
    <div
      ref={ref}
      className={["as-skel", className].filter(Boolean).join(" ")}
      style={style}
      aria-hidden="true"
    />
  );
});

export default Skeleton;
