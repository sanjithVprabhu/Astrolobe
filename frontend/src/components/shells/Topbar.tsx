/**
 * Topbar — the chrome strip that sits on top of every console shell.
 *
 * Renders the brand mark + wordmark (left), breadcrumbs (center), and an
 * optional snapshot chip, live pulse, plus bell + help icon buttons on
 * the right. Server Component — no `"use client"` needed.
 *
 * Used by `OrgShell`. The same component is intended to be reused by
 * `ClusterShell` (cluster-scope) and any future shell — the only inputs
 * it needs are the crumb list, snapshot id, and the live flag.
 */

import Link from "next/link";
import type { ReactNode } from "react";

export interface TopbarProps {
  /** Breadcrumb trail, left-to-right (e.g. `["acme", "Dashboard"]`). */
  crumbs: string[];
  /** Optional snapshot id (LSN hex string) — renders a mono chip. */
  snapshot?: string | null;
  /** When true, renders a brass pulse chip indicating "live". */
  live?: boolean;
  /** Optional override for the right-most cluster (replaces bell + help). */
  right?: ReactNode;
}

export function Topbar({
  crumbs,
  snapshot = null,
  live = false,
  right,
}: TopbarProps): ReactNode {
  return (
    <header className="as-shell-topbar" role="banner">
      <Link href="/" className="as-shell-brand" aria-label="Astrolobe home">
        <span className="as-mark as-shell-brand-mark" aria-hidden="true" />
        <span>astrolobe</span>
      </Link>

      <nav className="as-shell-crumbs" aria-label="Breadcrumb">
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <span
              key={`${crumb}-${i}`}
              style={{ display: "inline-flex", alignItems: "center", gap: "var(--as-space-3)", minWidth: 0 }}
            >
              {isLast ? (
                <span className="as-shell-crumb" aria-current="page">
                  {crumb}
                </span>
              ) : (
                <Link
                  href={crumbHref(crumbs, i)}
                  className="as-shell-crumb"
                >
                  {crumb}
                </Link>
              )}
              {!isLast && (
                <span className="as-shell-crumb-sep" aria-hidden="true">
                  <ChevronRight />
                </span>
              )}
            </span>
          );
        })}
      </nav>

      <div className="as-shell-topbar-right">
        {(snapshot || live) && (
          <div className="as-shell-topbar-meta">
            {live && (
              <span
                className="as-chip as-chip--accent"
                aria-label="Live"
                title="Live"
              >
                <span className="as-pulse" aria-hidden="true" />
                live
              </span>
            )}
            {snapshot && (
              <span
                className="as-chip"
                aria-label={`Snapshot ${snapshot}`}
                title={`Snapshot ${snapshot}`}
              >
                snapshot&nbsp;{snapshot}
              </span>
            )}
          </div>
        )}

        {right ?? (
          <>
            <button
              type="button"
              className="as-shell-iconbtn"
              aria-label="Notifications"
              data-notifications-trigger
            >
              <BellIcon />
            </button>
            <button
              type="button"
              className="as-shell-iconbtn"
              aria-label="Help"
            >
              <HelpIcon />
            </button>
          </>
        )}
      </div>
    </header>
  );
}

/**
 * Build a sensible href for a non-last crumb. The first crumb is the
 * org (or cluster) name; links back to that scope's overview.
 */
function crumbHref(crumbs: string[], index: number): string {
  if (index === 0) {
    // First crumb is the scope root — link to its overview.
    return `/${slug(crumbs[0] ?? "")}/dashboard`;
  }
  // Intermediate crumbs: build `/org/.../segment/...` from the trail so
  // far. This is a best-effort static guess — pages can override with
  // their own links via the Topbar `right` slot or by composing their
  // own breadcrumb region when they need full control.
  return "/" + crumbs.slice(0, index + 1).map(slug).join("/");
}

function slug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}


/* ---------------------------------------------------------------------
   Inline icons (24×24 viewBox, stroke-only, currentColor).
   Matches the `.as-ico` class contract from components.css §9.
   ------------------------------------------------------------------- */

function ChevronRight(): ReactNode {
  return (
    <svg
      className="as-ico"
      style={{ width: 12, height: 12, opacity: 0.6 }}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function BellIcon(): ReactNode {
  return (
    <svg
      className="as-ico"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

function HelpIcon(): ReactNode {
  return (
    <svg
      className="as-ico"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5" />
      <path d="M12 17h.01" />
    </svg>
  );
}
