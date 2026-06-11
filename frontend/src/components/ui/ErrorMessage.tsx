"use client";

import { forwardRef, type CSSProperties, type ReactNode } from "react";

/**
 * ErrorMessage — inline error display for data-fetching screens.
 *
 * Renders a transparent `as-card` with a 3px critical left rail
 * (sibling of the brass `.as-card--hitl` rail — same primitive, red
 * family), a title, the error body, and an optional retry button.
 *
 * Use this in screens where a fetcher has returned an error and you
 * want a consistent "this didn't work, try again" affordance. For
 * uncaught render errors, mount an `ErrorBoundary` higher in the
 * tree instead.
 */
export interface ErrorMessageProps {
  error: Error | string;
  /**
   * Optional retry callback. When provided, a "Try again" button
   * renders in the footer. Omit it for read-only error displays
   * (e.g. inline 404 banners).
   */
  onRetry?: () => void;
  /** Override the default "Something went wrong" title. */
  title?: ReactNode;
  /** Optional class merged into the card root. */
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
}

function errorText(error: Error | string): string {
  return typeof error === "string" ? error : error.message;
}

const ErrorMessage = forwardRef<HTMLDivElement, ErrorMessageProps>(function ErrorMessage(
  { error, onRetry, title, className },
  ref
) {
  const rootClass = ["as-card as-card--ghost as-rail--critical", className]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={ref} role="alert" className={rootClass} style={ROOT_STYLE}>
      <div style={BODY_STYLE}>
        <h3 style={TITLE_STYLE}>{title ?? "Something went wrong"}</h3>
        <p style={BODY_TEXT_STYLE}>{errorText(error)}</p>
        {onRetry != null && (
          <div>
            <button type="button" className="as-btn as-btn--secondary as-btn--sm" onClick={onRetry}>
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

const ROOT_STYLE: CSSProperties = {
  display: "block",
  width: "100%",
};

const BODY_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--as-space-3)",
  padding: "var(--as-space-5) var(--as-space-7)",
};

const TITLE_STYLE: CSSProperties = {
  margin: 0,
  fontFamily: "var(--as-font-sans)",
  fontSize: "var(--as-text-16)",
  fontWeight: "var(--as-weight-semibold)",
  lineHeight: "var(--as-leading-snug)",
  color: "var(--as-text-primary)",
};

const BODY_TEXT_STYLE: CSSProperties = {
  margin: 0,
  fontFamily: "var(--as-font-sans)",
  fontSize: "var(--as-text-12)",
  lineHeight: "var(--as-leading-body)",
  color: "var(--as-text-secondary)",
  wordBreak: "break-word",
};

export default ErrorMessage;
