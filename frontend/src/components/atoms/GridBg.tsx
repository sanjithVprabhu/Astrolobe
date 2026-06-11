// =====================================================================
// GridBg · radial-masked grid background
// ---------------------------------------------------------------------
// Source of truth:
//   /Frontend/frontendDocs/AstrolobeDocs/components.md §10
//   "`Frame`, `GridBg` — Base 1280×800 frame + the radial-masked grid."
//
// Used by every pre-auth screen as the AuthShell backdrop. The grid
// sits behind the form, fades to transparent at the edges via a
// radial mask, and is purely decorative.
//
// Implementation: a single `position: fixed` layer with two CSS
// linear-gradients (horizontal + vertical hairlines) and a CSS
// radial-gradient `mask-image`. No SVG, no JS, no state.
//
// Server-component compatible (no "use client").
// =====================================================================

import type { CSSProperties, ReactElement } from "react";

export interface GridBgProps {
  /** Grid cell size in pixels. Default 32. */
  cellSize?: number;
  /**
   * Mask center. Default `"50% 35%"` — the grid concentrates behind
   * the form's vertical center, which lands the strongest density
   * right under the wordmark.
   */
  centerX?: string;
  centerY?: string;
  /**
   * Mask radius. Default `"75%"` — soft falloff to transparent at
   * the corners.
   */
  maskRadius?: string;
  /** Line opacity. Default 0.6 (sits behind content, never competes). */
  opacity?: number;
  /** Optional z-index; default 0 (sits behind any z>0 content). */
  zIndex?: number;
  /** Optional className. */
  className?: string;
  /** Optional inline style overrides. */
  style?: CSSProperties;
}

/**
 * GridBg — the subtle, radial-masked grid behind pre-auth screens.
 *
 * The grid is fixed (covers the viewport regardless of scroll) and
 * `pointer-events: none` (never interferes with the form). Layer
 * your content above with `position: relative; zIndex: 1` (or any
 * z-index higher than the grid's).
 */
export default function GridBg({
  cellSize = 32,
  centerX = "50%",
  centerY = "35%",
  maskRadius = "75%",
  opacity = 0.6,
  zIndex = 0,
  className,
  style,
}: GridBgProps): ReactElement {
  const merged: CSSProperties = {
    position: "fixed",
    inset: 0,
    zIndex,
    pointerEvents: "none",
    // Two linear gradients → a 1px hairline grid. We use
    // `var(--as-line-faint)` (the inside-card divider token) so the
    // grid reads as a hairline, not a stroke.
    backgroundImage:
      `linear-gradient(var(--as-line-faint) 1px, transparent 1px),` +
      `linear-gradient(90deg, var(--as-line-faint) 1px, transparent 1px)`,
    backgroundSize: `${cellSize}px ${cellSize}px`,
    // Radial mask — visible in the center, fades to transparent at
    // the corners. We set both `mask-image` and `-webkit-mask-image`
    // for cross-browser coverage.
    maskImage: `radial-gradient(circle at ${centerX} ${centerY}, black 0%, transparent ${maskRadius})`,
    WebkitMaskImage: `radial-gradient(circle at ${centerX} ${centerY}, black 0%, transparent ${maskRadius})`,
    opacity,
    ...style,
  };

  return <div aria-hidden="true" className={className} style={merged} />;
}
