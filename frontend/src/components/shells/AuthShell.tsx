/**
 * AuthShell — the pre-auth console layout.
 *
 * Wraps all four pre-auth screens (Sign in, Sign up, Invitation, Onboarding)
 * with a centered column, the brand mark + wordmark at the top, the page body
 * in a 380px max-width column, and a footer with build version + links.
 *
 * Server Component — no `"use client"` needed. Pure layout.
 *
 * Spec: `Frontend/frontendDocs/AstrolobeDocs/components.md` §10
 * Usage: `Frontend/frontendDocs/AstrolobeDocs/screens/01-sign-in.md`
 */

import type { ReactNode } from "react";
import { Mark } from "@/components/atoms/Mark";

export interface AuthShellProps {
  /** The page body (form, headings, etc.) — centered in a 380px column. */
  children: ReactNode;
  /** Footer line — defaults to the Astrolabe console build tag. */
  footer?: string;
  /** Show the brand mark + wordmark above the body. Default: true. */
  showBrand?: boolean;
  /** Optional accent line — used by the invitation screen. */
  eyebrow?: string;
}

const DEFAULT_FOOTER = "Astrolobe · console build 1.0.0+a4f81 · changelog →";

/**
 * A subtle radial-masked grid background used by all auth screens.
 * Pure CSS — no JS, no SVG, no extra dependencies.
 */
function GridBg() {
  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        backgroundImage:
          "linear-gradient(var(--as-line-faint) 1px, transparent 1px), linear-gradient(90deg, var(--as-line-faint) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
        maskImage:
          "radial-gradient(circle at 50% 35%, black 0%, transparent 75%)",
        WebkitMaskImage:
          "radial-gradient(circle at 50% 35%, black 0%, transparent 75%)",
        opacity: 0.6,
      }}
    />
  );
}

export default function AuthShell({
  children,
  footer = DEFAULT_FOOTER,
  showBrand = true,
  eyebrow,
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
            maxWidth: 380,
            display: "flex",
            flexDirection: "column",
            gap: 22,
          }}
        >
          {eyebrow && (
            <div
              className="as-eyebrow"
              style={{ textAlign: "center", marginBottom: -8 }}
            >
              {eyebrow}
            </div>
          )}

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
        <span className="as-eyebrow" style={{ fontSize: 10 }}>
          {footer}
        </span>
        <nav
          aria-label="Auth footer"
          style={{ display: "flex", gap: "var(--as-space-6)" }}
        >
          <a
            href="https://docs.astrolabe.io"
            className="as-eyebrow"
            style={{
              fontSize: 10,
              color: "var(--as-text-tertiary)",
              textDecoration: "none",
            }}
          >
            Docs
          </a>
          <a
            href="https://status.astrolabe.io"
            className="as-eyebrow"
            style={{
              fontSize: 10,
              color: "var(--as-text-tertiary)",
              textDecoration: "none",
            }}
          >
            Status
          </a>
          <a
            href="/privacy"
            className="as-eyebrow"
            style={{
              fontSize: 10,
              color: "var(--as-text-tertiary)",
              textDecoration: "none",
            }}
          >
            Privacy
          </a>
        </nav>
      </footer>
    </div>
  );
}
