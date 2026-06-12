/**
 * ClusterShell — the cluster-scope console layout.
 *
 * Same chrome as `OrgShell` (248px sidebar + 56px topbar + content via
 * CSS grid), with a richer cluster-specific sidebar. Wraps every
 * cluster-scope screen: Overview, Workbench, EXPLAIN, Observability,
 * Security, Operations, …
 *
 * The `clusterId` prop is required — it threads through `itemHref` so
 * every sidebar link produces a real `/clusters/{id}/{segment}` URL.
 *
 * The `active` prop is optional; if omitted, the shell derives the
 * active item from the current URL pathname (the last segment), so
 * each page under `/clusters/[id]/*` automatically highlights the
 * correct sidebar entry without having to pass the prop explicitly.
 *
 *   clusterId (string)              — the cluster slug (e.g. "acme-prod")
 *                                      used in every sidebar href.
 *   active   (string | undefined)   — override the active item; defaults
 *                                      to the last URL segment.
 *   crumbs   (string[] | undefined) — breadcrumb path, e.g.
 *                                      `["acme-prod", "EXPLAIN", "q_8a3f12 · ANALYZE"]`.
 *                                      Defaults to `[clusterId, lastSegment]`.
 *   snapshot (string | null | undefined) — optional LSN hex rendered
 *                                      as a mono chip in the topbar.
 *   live     (boolean | undefined)   — when true, renders a brass
 *                                      `.as-pulse` dot in the topbar
 *                                      meta cluster.
 *   children (ReactNode)             — the page body. Renders inside
 *                                      `.as-shell-main` and is expected
 *                                      to fill that area (typically a
 *                                      scrollable column).
 *
 * Client Component — the active state needs to re-render on client
 * navigation. Nav items wrap their label in `<Link>` for client-side
 * navigation; the rest of the shell (Topbar, sidebar markup) is
 * stateless and could be a server component, but the active-state
 * hook is a client boundary either way.
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Topbar } from "./Topbar";

export interface ClusterShellProps {
  clusterId: string;
  active?: string;
  crumbs?: string[];
  snapshot?: string | null;
  live?: boolean;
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
    label: "Cluster",
    items: [
      { id: "overview", label: "Overview", iconKey: "cluster" },
      { id: "databases", label: "Databases", iconKey: "table" },
    ],
  },
  {
    label: "Query",
    items: [
      { id: "workbench", label: "Workbench", iconKey: "console" },
      { id: "explain", label: "EXPLAIN", iconKey: "flow" },
      { id: "query-stats", label: "Query stats", iconKey: "chart" },
      { id: "slow-query", label: "Slow queries", iconKey: "clock" },
    ],
  },
  {
    label: "Observability",
    items: [
      { id: "metrics", label: "Metrics", iconKey: "chart" },
      { id: "logs", label: "Logs", iconKey: "list" },
      { id: "tracing", label: "Tracing v2", iconKey: "flow" },
      { id: "system-tables", label: "_system.*", iconKey: "table" },
    ],
  },
  {
    label: "AI lifecycle",
    items: [
      {
        id: "embedding-pipeline",
        label: "Embedding pipeline",
        iconKey: "spark",
      },
      { id: "model-registry", label: "Model registry", iconKey: "box" },
      { id: "embedding-migration", label: "Migration", iconKey: "arrow" },
    ],
  },
  {
    label: "Recovery",
    items: [
      { id: "backups", label: "Backups", iconKey: "archive" },
      { id: "replication", label: "Replication v2", iconKey: "copy" },
    ],
  },
  {
    label: "Security",
    items: [
      { id: "users", label: "Users", iconKey: "users" },
      { id: "rbac", label: "RBAC", iconKey: "shield" },
      { id: "rls", label: "RLS", iconKey: "lock" },
      { id: "audit", label: "Audit", iconKey: "history" },
    ],
  },
  {
    label: "Operations",
    items: [
      { id: "connectivity", label: "Connectivity", iconKey: "plug" },
      { id: "compactions", label: "Compactions", iconKey: "compress" },
      { id: "config", label: "Config", iconKey: "settings" },
      { id: "maintenance", label: "Maintenance", iconKey: "wrench" },
      { id: "integrations", label: "Integrations", iconKey: "plug" },
    ],
  },
];

/** Friendly label for each sidebar id — used in the topbar crumb trail. */
const ITEM_LABEL: Readonly<Record<string, string>> = {
  overview: "Overview",
  databases: "Databases",
  workbench: "Workbench",
  explain: "EXPLAIN",
  "query-stats": "Query stats",
  "slow-query": "Slow queries",
  metrics: "Metrics",
  logs: "Logs",
  tracing: "Tracing v2",
  "system-tables": "_system.*",
  "embedding-pipeline": "Embedding pipeline",
  "model-registry": "Model registry",
  "embedding-migration": "Migration",
  backups: "Backups",
  replication: "Replication v2",
  users: "Users",
  rbac: "RBAC",
  rls: "RLS",
  audit: "Audit",
  connectivity: "Connectivity",
  compactions: "Compactions",
  config: "Config",
  maintenance: "Maintenance",
  integrations: "Integrations",
};

/** Reverse map: directory/segment → sidebar id. */
const SEGMENT_TO_ACTIVE: Readonly<Record<string, string>> = {
  overview: "overview",
  databases: "databases",
  workbench: "workbench",
  explain: "explain",
  "query-stats": "query-stats",
  "slow-query": "slow-query",
  metrics: "metrics",
  logs: "logs",
  tracing: "tracing",
  "system-tables": "system-tables",
  "embedding-pipeline": "embedding-pipeline",
  "model-registry": "model-registry",
  "embedding-migration": "embedding-migration",
  backups: "backups",
  replication: "replication",
  users: "users",
  rbac: "rbac",
  rls: "rls",
  audit: "audit",
  connectivity: "connectivity",
  compactions: "compactions",
  config: "config",
  maintenance: "maintenance",
  integrations: "integrations",
  // Legacy / off-sidebar aliases:
  tables: "databases",
  migrations: "databases",
  operations: "compactions",
  "schema-designer": "databases",
};

export function ClusterShell({
  clusterId,
  active: explicitActive,
  crumbs,
  snapshot = null,
  live = false,
  children,
}: ClusterShellProps): ReactNode {
  const pathname = usePathname() ?? "";
  // Last non-empty segment under the layout — used to auto-pick the
  // active sidebar item when `active` is not passed.
  const rawSegment =
    pathname.split("/").filter(Boolean).pop() ?? "overview";
  const segmentActive = SEGMENT_TO_ACTIVE[rawSegment] ?? rawSegment;
  const active = explicitActive ?? segmentActive;

  const resolvedCrumbs =
    crumbs && crumbs.length > 0
      ? crumbs
      : [clusterId, ITEM_LABEL[active] ?? active];

  return (
    <div className="as-shell">
      <Topbar crumbs={resolvedCrumbs} snapshot={snapshot} live={live} />

      <aside
        className="as-shell-sidebar"
        aria-label="Cluster navigation"
      >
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
                      href={itemHref(clusterId, item.id)}
                      className="as-shell-nav-item"
                      aria-current={isActive ? "page" : undefined}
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

export default ClusterShell;


function itemHref(clusterId: string, itemId: string): string {
  return `/clusters/${clusterId}/${itemId}`;
}


/* ---------------------------------------------------------------------
   Sidebar icons (24×24 viewBox, stroke-only, currentColor)
   ------------------------------------------------------------------- */

type IconKey =
  | "cluster"
  | "table"
  | "console"
  | "flow"
  | "chart"
  | "clock"
  | "list"
  | "spark"
  | "box"
  | "arrow"
  | "archive"
  | "copy"
  | "users"
  | "shield"
  | "lock"
  | "history"
  | "plug"
  | "compress"
  | "settings"
  | "wrench";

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
    case "cluster":
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <circle cx="4" cy="6" r="2" />
          <circle cx="20" cy="6" r="2" />
          <circle cx="4" cy="18" r="2" />
          <circle cx="20" cy="18" r="2" />
          <path d="M5.7 7.3L10 10M18.3 7.3L14 10M5.7 16.7L10 14M18.3 16.7L14 14" />
        </>
      );
    case "table":
      return (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 10h18M9 4v16" />
        </>
      );
    case "console":
      return (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M7 10l3 2-3 2M12 14h5" />
        </>
      );
    case "flow":
      return (
        <>
          <circle cx="6" cy="6" r="2" />
          <circle cx="18" cy="6" r="2" />
          <circle cx="6" cy="18" r="2" />
          <circle cx="18" cy="18" r="2" />
          <path d="M8 6h8M6 8v8M18 8v8M8 18h8" />
        </>
      );
    case "chart":
      return (
        <>
          <path d="M4 20h16" />
          <path d="M6 16v-4M11 16V8M16 16v-6M21 16V4" />
        </>
      );
    case "clock":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      );
    case "list":
      return (
        <>
          <path d="M8 6h13M8 12h13M8 18h13" />
          <circle cx="4" cy="6" r="1" />
          <circle cx="4" cy="12" r="1" />
          <circle cx="4" cy="18" r="1" />
        </>
      );
    case "spark":
      return (
        <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" />
      );
    case "box":
      return (
        <>
          <path d="M3 7l9-4 9 4-9 4-9-4z" />
          <path d="M3 7v10l9 4 9-4V7" />
          <path d="M12 11v10" />
        </>
      );
    case "arrow":
      return (
        <>
          <path d="M5 12h14" />
          <path d="M13 6l6 6-6 6" />
        </>
      );
    case "archive":
      return (
        <>
          <rect x="3" y="4" width="18" height="4" rx="1" />
          <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
          <path d="M10 12h4" />
        </>
      );
    case "copy":
      return (
        <>
          <rect x="8" y="8" width="13" height="13" rx="2" />
          <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
        </>
      );
    case "users":
      return (
        <>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M15 20c0-2.5 1.7-4.5 4-5" />
        </>
      );
    case "shield":
      return <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />;
    case "lock":
      return (
        <>
          <rect x="4" y="11" width="16" height="10" rx="1.5" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </>
      );
    case "history":
      return (
        <>
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l3 2" />
        </>
      );
    case "plug":
      return (
        <>
          <path d="M9 2v6M15 2v6" />
          <path d="M6 8h12v3a6 6 0 0 1-12 0V8z" />
          <path d="M12 17v5" />
        </>
      );
    case "compress":
      return (
        <>
          <path d="M4 9l5-5v3h6V4l5 5-5 5v-3H9v3z" />
          <path d="M4 15h16" />
        </>
      );
    case "settings":
      return (
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1A2 2 0 1 1 4.4 17l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8L4.2 7.2A2 2 0 1 1 7 4.4l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1A2 2 0 1 1 19.6 7l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
      );
    case "wrench":
      return <path d="M14 7a4 4 0 1 1 5 5l-9 9-4-1-1-4 9-9z" />;
  }
}
