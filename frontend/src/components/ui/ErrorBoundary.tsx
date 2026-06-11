"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

/**
 * ErrorBoundary — React error boundary that catches render-phase errors
 * thrown by any descendant and renders a fallback UI instead of
 * crashing the whole tree.
 *
 * Implementation: standard class component (React 19 still supports
 * `getDerivedStateFromError` + `componentDidCatch`). Mount this anywhere
 * in the tree; it doesn't need the Next.js `error.tsx` route convention
 * to be useful inside a single client component subtree.
 *
 * The default fallback uses `as-card` + `as-rail--critical` with a
 * "Try again" button that resets internal state. Pass `fallback` to
 * take over rendering entirely (signature: `(error, reset) => ReactNode`).
 *
 * The boundary logs to the console by default. Pass `onError` to hook
 * in additional handlers (the spec forbids an external error reporting
 * service, but a caller can still do its own thing).
 */
export interface ErrorBoundaryProps {
  children: ReactNode;
  /**
   * Optional custom fallback renderer. Receives the caught error and a
   * `reset` function the UI should call when the user retries.
   */
  fallback?: (error: Error, reset: () => void) => ReactNode;
  /** Optional callback fired after the boundary catches an error. */
  onError?: (error: Error, info: ErrorInfo) => void;
  /** Optional callback fired when the user clicks "Try again" (after reset). */
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

const INITIAL_STATE: ErrorBoundaryState = { hasError: false, error: null };

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = INITIAL_STATE;

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
    if (typeof console !== "undefined") {
      console.error("[ErrorBoundary]", error, info.componentStack);
    }
  }

  reset = (): void => {
    this.setState(INITIAL_STATE);
    this.props.onReset?.();
  };

  render(): ReactNode {
    const { children, fallback } = this.props;
    if (!this.state.hasError || this.state.error === null) {
      return children;
    }
    if (fallback) {
      return fallback(this.state.error, this.reset);
    }
    return <DefaultFallback error={this.state.error} onRetry={this.reset} />;
  }
}

interface DefaultFallbackProps {
  error: Error;
  onRetry: () => void;
}

function DefaultFallback({ error, onRetry }: DefaultFallbackProps): ReactNode {
  const digest =
    "digest" in error && typeof (error as { digest?: unknown }).digest === "string"
      ? (error as { digest: string }).digest
      : null;

  return (
    <div
      role="alert"
      style={{
        maxWidth: 560,
        margin: "var(--as-space-7) auto",
        padding: "0 var(--as-space-5)",
      }}
    >
      <div
        className="as-card as-rail--critical"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-4)",
          padding: "var(--as-space-5) var(--as-space-7)",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: "var(--as-font-sans)",
            fontSize: "var(--as-text-16)",
            fontWeight: "var(--as-weight-semibold)",
            lineHeight: "var(--as-leading-snug)",
            color: "var(--as-text-primary)",
          }}
        >
          Something went wrong
        </h2>
        <p
          style={{
            margin: 0,
            fontFamily: "var(--as-font-sans)",
            fontSize: "var(--as-text-13)",
            lineHeight: "var(--as-leading-body)",
            color: "var(--as-text-secondary)",
            wordBreak: "break-word",
          }}
        >
          {error.message || "An unexpected error occurred."}
        </p>
        {digest != null && (
          <p
            style={{
              margin: 0,
              fontFamily: "var(--as-font-mono)",
              fontSize: "var(--as-text-11)",
              color: "var(--as-text-tertiary)",
              letterSpacing: "var(--as-tracking-eyebrow)",
              textTransform: "uppercase",
            }}
          >
            digest · {digest}
          </p>
        )}
        <div>
          <button type="button" className="as-btn as-btn--secondary" onClick={onRetry}>
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

export default ErrorBoundary;
