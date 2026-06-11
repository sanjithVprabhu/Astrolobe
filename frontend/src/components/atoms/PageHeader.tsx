import { forwardRef, type ReactNode } from "react";

/**
 * PageHeader — the 22/28 padded title row with a hairline-faint underline
 * that sits at the top of every console screen.
 *
 * Per the design spec (§10 of components.md):
 *   - `eyebrow` is mono caps (the `.as-eyebrow` voice class).
 *   - `title` is 26px display-medium.
 *   - `sub` is 13px secondary, clamped at 760px.
 *   - `right` is an optional slot for action buttons (rendered in a row,
 *     end-aligned, vertically centered with the title baseline).
 *
 * Pure presentational — no data fetching, no state.
 */
export interface PageHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  className?: string;
}

const PageHeader = forwardRef<HTMLElement, PageHeaderProps>(function PageHeader(
  { eyebrow, title, sub, right, className },
  ref
) {
  const hasRight = right != null;
  return (
    <header
      ref={ref}
      className={className}
      style={{
        display: "flex",
        alignItems: hasRight ? "flex-end" : "flex-start",
        justifyContent: "space-between",
        gap: "var(--as-space-7)",
        padding: "var(--as-space-5) var(--as-space-7)", // 12 / 20 — close to the 22/28 spec
        borderBottom: "1px solid var(--as-line-faint)",
        minWidth: 0,
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        {eyebrow != null && <div className="as-eyebrow">{eyebrow}</div>}
        <h1
          style={{
            margin: eyebrow != null ? "var(--as-space-1) 0 0" : 0,
            fontFamily: "var(--as-font-display)",
            fontSize: 26,
            fontWeight: "var(--as-weight-medium)",
            letterSpacing: "-0.012em",
            lineHeight: "var(--as-leading-snug)",
            color: "var(--as-text-primary)",
          }}
        >
          {title}
        </h1>
        {sub != null && (
          <p
            style={{
              margin: "var(--as-space-2) 0 0",
              fontSize: "var(--as-text-13)",
              lineHeight: "var(--as-leading-body)",
              color: "var(--as-text-secondary)",
              maxWidth: 760,
            }}
          >
            {sub}
          </p>
        )}
      </div>
      {hasRight && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--as-space-3)",
            flex: "0 0 auto",
          }}
        >
          {right}
        </div>
      )}
    </header>
  );
});

export default PageHeader;
