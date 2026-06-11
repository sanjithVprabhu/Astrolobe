/**
 * OrgShell — the organization-scope console layout.
 *
 * Lays out the 248px left sidebar, 56px topbar, and a content slot
 * via a CSS grid. The sidebar ships with the five org-scope groups
 * (Overview, Identity, Finance, Trust, System); the active item is
 * indicated by `aria-current="page"` and a 2px brass left rail
 * drawn via `::before`.
 *
 * Wraps every org-scope screen (Dashboard, Clusters, Members,
 * Billing, etc.). Server Component — no `"use client"` needed.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import { Topbar } from "./Topbar";

export interface OrgShellProps {
  /**
   * The identifier of the active sidebar item. Matches the `id`
   * field in the `SIDEBAR_GROUPS` config below.
   */
  active: string;
  /**
   * Breadcrumb trail rendered in the topbar (e.g. `["acme", "Dashboard"]`).
   * The first crumb is treated as the org slug for sidebar hrefs.
   */
  crumbs?: string[];
  /** Optional snapshot id (LSN hex string) — renders a mono chip. */
  snapshot?: string | null;
  /** When true, renders a brass pulse chip indicating "live". */
  live?: boolean;
  /** The page body (page header + cards/tables/etc.). */
  children: ReactNode;
}

interface NavItem {
  id: string;
  label: string;
  iconKey: IconKey;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const SIDEBAR_GROUPS: readonly NavGroup[] = [
  {
    label: "Overview",
    items: [
      { id: "dashboard", label: "Dashboard", iconKey: "home" },
      { id: "clusters",  label: "Clusters",  iconKey: "cluster" },
    ],
  },
  {
    label: "Identity",
    items: [
      { id: "members", label: "Members", iconKey: "users" },
      { id: "roles",   label: "Roles",   iconKey: "shield" },
      { id: "sso",     label: "SSO v2",  iconKey: "key" },
      { id: "tokens",  label: "Tokens",  iconKey: "lock" },
    ],
  },
  {
    label: "Finance",
    items: [
      { id: "billing", label: "Billing", iconKey: "card" },
      { id: "usage",   label: "Usage",   iconKey: "bolt" },
    ],
  },
  {
    label: "Trust",
    items: [
      { id: "audit",      label: "Audit",      iconKey: "history" },
      { id: "compliance", label: "Compliance", iconKey: "check" },
    ],
  },
  {
    label: "System",
    items: [
      { id: "settings", label: "Settings", iconKey: "settings" },
    ],
  },
];

export function OrgShell({
  active,
  crumbs = [],
  snapshot = null,
  live = false,
  children,
}: OrgShellProps): ReactNode {
  const orgSlug = slug(crumbs[0] ?? "");

  return (
    <div className="as-shell">
      <Topbar crumbs={crumbs} snapshot={snapshot} live={live} />

      <aside className="as-shell-sidebar" aria-label="Organization navigation">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.label} className="as-shell-nav-group">
            <span className="as-eyebrow as-shell-nav-group-label">
              {group.label}
            </span>
            <ul className="as-shell-nav-list">
              {group.items.map((item) => {
                const isActive = item.id === active;
                return (
                  <li key={item.id}>
                    <Link
                      href={itemHref(orgSlug, item.id)}
                      className="as-shell-nav-item"
                      {...(isActive ? { "aria-current": "page" as const } : {})}
                    >
                      <NavIcon iconKey={item.iconKey} />
                      <span className="as-shell-nav-item-label">
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </aside>

      <main className="as-shell-main">{children}</main>
    </div>
  );
}

export default OrgShell;


/* ---------------------------------------------------------------------
   Helpers
   ------------------------------------------------------------------- */

function itemHref(orgSlug: string, itemId: string): string {
  // When the org slug is known (e.g. "acme"), produce `/acme/dashboard`.
  // When it isn't, fall back to a flat `/{itemId}` so the link still
  // resolves to a real route once one exists.
  return orgSlug ? `/${orgSlug}/${itemId}` : `/${itemId}`;
}

function slug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}


/* ---------------------------------------------------------------------
   Sidebar icons (24×24 viewBox, stroke-only, currentColor)
   ------------------------------------------------------------------- */

type IconKey =
  | "home"
  | "cluster"
  | "users"
  | "shield"
  | "key"
  | "lock"
  | "card"
  | "bolt"
  | "history"
  | "check"
  | "settings";

function NavIcon({ iconKey }: { iconKey: IconKey }): ReactNode {
  return (
    <svg
      className="as-ico as-shell-nav-item-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {renderIconPath(iconKey)}
    </svg>
  );
}

function renderIconPath(iconKey: IconKey): ReactNode {
  switch (iconKey) {
    case "home":
      return <path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" />;
    case "cluster":
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <circle cx="4" cy="6"  r="2" />
          <circle cx="20" cy="6" r="2" />
          <circle cx="4" cy="18" r="2" />
          <circle cx="20" cy="18" r="2" />
          <path d="M5.7 7.3L10 10M18.3 7.3L14 10M5.7 16.7L10 14M18.3 16.7L14 14" />
        </>
      );
    case "users":
      return (
        <>
          <circle cx="9"  cy="8"  r="3" />
          <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M15 20c0-2.5 1.7-4.5 4-5" />
        </>
      );
    case "shield":
      return <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />;
    case "key":
      return (
        <>
          <circle cx="8" cy="15" r="4" />
          <path d="M11 12l9-9M16 7l3 3M18 5l3 3" />
        </>
      );
    case "lock":
      return (
        <>
          <rect x="4" y="11" width="16" height="10" rx="1.5" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </>
      );
    case "card":
      return (
        <>
          <rect x="3" y="6" width="18" height="13" rx="2" />
          <path d="M3 10h18M7 15h3" />
        </>
      );
    case "bolt":
      return <path d="M13 3L4 14h7l-1 7 9-11h-7l1-7z" />;
    case "history":
      return (
        <>
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l3 2" />
        </>
      );
    case "check":
      return <path d="M4 12l5 5 11-12" />;
    case "settings":
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1A2 2 0 1 1 4.4 17l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8L4.2 7.2A2 2 0 1 1 7 4.4l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1A2 2 0 1 1 19.6 7l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </>
      );
  }
}
