import { forwardRef, type CSSProperties } from "react";

/**
 * LoadingSpinner — a brass ring that rotates using the `as-spin`
 * keyframe defined in components.css (matches the spinner used by
 * `.as-btn[data-loading="true"]::after`, just made user-visible).
 *
 * Three sizes matching the spec:
 *   - `sm`  16px  (inline, dense contexts)
 *   - `md`  24px  (default — most call sites)
 *   - `lg`  32px  (full-page / card hero)
 *
 * No `"use client"` — pure presentational, no hooks or handlers.
 * Renders as `role="status"` with an `aria-label` so screen readers
 * announce "Loading" while the spinner is on screen.
 */
export type SpinnerSize = "sm" | "md" | "lg";

export interface LoadingSpinnerProps {
  size?: SpinnerSize;
  /** Accessible label announced while the spinner is visible. */
  title?: string;
  /** Optional class merged onto the root element. */
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
}

const SIZE_PX: Record<SpinnerSize, number> = {
  sm: 16,
  md: 24,
  lg: 32,
};

const LoadingSpinner = forwardRef<HTMLDivElement, LoadingSpinnerProps>(function LoadingSpinner(
  { size = "md", title = "Loading", className },
  ref
) {
  const px = SIZE_PX[size];
  const style: CSSProperties = {
    width: px,
    height: px,
    border: "1.5px solid var(--as-accent)",
    borderTopColor: "transparent",
    borderRadius: "var(--as-radius-full)",
    animation: "as-spin 720ms linear infinite",
    display: "inline-block",
    flexShrink: 0,
    boxSizing: "border-box",
    verticalAlign: "middle",
  };

  return (
    <div
      ref={ref}
      role="status"
      aria-label={title}
      className={className}
      style={style}
    />
  );
});

export default LoadingSpinner;
