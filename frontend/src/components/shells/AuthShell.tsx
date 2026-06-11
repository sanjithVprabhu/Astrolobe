/**
 * AuthShell — the pre-auth console layout.
 *
 * Wraps all four pre-auth screens (Sign in, Sign up, Invitation, Onboarding)
 * with a centered column, the brand mark + wordmark at the top, the page
 * body in a 380px max-width column, and a footer with build version +
 * changelog/Docs/Status/Privacy links.
 *
 * Server Component — no `"use client"` directive. Pure layout. The shell
 * is just a wrapper; auth logic, form state, and event handling belong
 * in the children passed in by the parent screen.
 *
 * The "changelog →" token and the Docs/Status/Privacy links are real
 * `<a href="#">` anchors so they're keyboard-focusable and clickable,
 * but `href="#"` is a visual no-op (no navigation, no onClick needed).
 *
 * Spec: `Frontend/frontendDocs/AstrolobeDocs/components.md` §10
 * Usage: `Frontend/frontendDocs/AstrolobeDocs/screens/01-sign-in.md`
 */

import type { ReactNode } from "react";
import { Mark } from "@/components/atoms/Mark";
import GridBg from "@/components/atoms/GridBg";

export interface AuthShellProps {
  /** The page body (form, headings, etc.) — centered in a 380px column. */
  children: ReactNode;
  /**
   * Footer line. Defaults to the Astrolobe console build tag.
   * If the string contains the literal `changelog`, the trailing
   * `changelog →` substring is rendered as a visual `<a>` (clickable
   * anchor with `href="#"` — purely decorative, no navigation).
   */
  footer?: string;
  /** Show the brand mark + wordmark above the body. Default: true. */
  showBrand?: boolean;
  /**
   * Override the centered column's max-width (in px). Default 380, which
   * fits the single-column auth screens (login, invite). Pass a larger
   * value (e.g. 880) for two-column screens (signup) or the 6-step
   * onboarding wizard. The shell padding + footer are unaffected.
   */
  maxWidth?: number;
}

const DEFAULT_FOOTER = "Astrolobe · console build 1.0.0+a4f81 · changelog →";

/**
 * Shared style for the small visual anchor (changelog + footer links).
 * Uses `--as-*` tokens only.
 */
const visualLinkStyle = {
  fontSize: 10,
  color: "var(--as-text-tertiary)",
  textDecoration: "none",
} as const;

/**
 * Render the footer string. If it contains a `changelog` token,
 * the trailing `changelog →` is split out and rendered as a
 * visual anchor. Otherwise the whole string is plain.
 */
function FooterLine({ text }: { text: string }) {
  const marker = "changelog";
  const idx = text.toLowerCase().indexOf(marker);
  if (idx < 0) {
    return (
      <span className="as-eyebrow" style={{ fontSize: 10 }}>
        {text}
      </span>
    );
  }
  const before = text.slice(0, idx);
  const tail = text.slice(idx);
  return (
    <span className="as-eyebrow" style={{ fontSize: 10 }}>
      {before}
      <a
        href="#"
        className="as-eyebrow"
        style={{ ...visualLinkStyle, color: "var(--as-text-secondary)" }}
      >
        {tail}
      </a>
    </span>
  );
}

export default function AuthShell({
  children,
  footer = DEFAULT_FOOTER,
  showBrand = true,
  maxWidth = 380,
}: AuthShellProps) {
  return (
    <div
      className="as-shell-auth"
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: "var(--as-bg)",
        position: "relative",
      }}
    >
      <GridBg />

      <main
        style={{
          position: "relative",
          zIndex: 1,
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "var(--as-space-10) var(--as-space-6)",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth,
            display: "flex",
            flexDirection: "column",
            gap: 22,
          }}
        >
          {showBrand && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-5)",
              }}
            >
              <Mark size={28} />
              <span
                style={{
                  fontFamily: "var(--as-font-display)",
                  fontSize: 22,
                  fontWeight: 500,
                  letterSpacing: "-0.012em",
                  color: "var(--as-text-primary)",
                }}
              >
                Astrolabe
              </span>
            </div>
          )}

          {children}
        </div>
      </main>

      <footer
        style={{
          position: "relative",
          zIndex: 1,
          padding: "var(--as-space-6) var(--as-space-8) var(--as-space-8)",
          width: "100%",
          maxWidth: 720,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--as-space-6)",
          color: "var(--as-text-tertiary)",
          fontSize: "var(--as-text-12)",
        }}
      >
        <FooterLine text={footer} />
        <nav
          aria-label="Auth footer"
          style={{ display: "flex", gap: "var(--as-space-6)" }}
        >
          <a href="#" className="as-eyebrow" style={visualLinkStyle}>
            Docs
          </a>
          <a href="#" className="as-eyebrow" style={visualLinkStyle}>
            Status
          </a>
          <a href="#" className="as-eyebrow" style={visualLinkStyle}>
            Privacy
          </a>
        </nav>
      </footer>
    </div>
  );
}
