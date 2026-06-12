/**
 * LoadingShell — streaming fallback for route-level Suspense boundaries.
 *
 * Renders a shell that mirrors the org/cluster layout structure so the
 * user sees a plausible frame immediately while the page content streams
 * in. Uses `as-skel` (shimmer) blocks for the sidebar and content area.
 *
 * Two variants via the `scope` prop:
 *   - "org"     — 248px sidebar + topbar + content (Dashboard, Billing, …)
 *   - "cluster" — 248px sidebar + topbar + content (metrics, query, …)
 *
 * Server Component — pure presentational, no hooks.
 */

import Skeleton from "@/components/ui/Skeleton";
import type { CSSProperties, ReactNode } from "react";

export type LoadingScope = "org" | "cluster";

export interface LoadingShellProps {
  scope?: LoadingScope;
}

/* ------------------------------------------------------------------ */
/*  Shared topbar skeleton                                             */
/* ------------------------------------------------------------------ */

function TopbarSkeleton(): ReactNode {
  return (
    <header
      className="as-shell-topbar"
      role="banner"
      style={{ height: 56 }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "0 16px", height: "100%" }}>
        <Skeleton width={24} height={24} rounded />
        <Skeleton width={80} height={14} />
      </div>
      <div style={{ flex: 1 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 16px" }}>
        <Skeleton width={20} height={20} rounded />
        <Skeleton width={20} height={20} rounded />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/*  Sidebar skeleton                                                   */
/* ------------------------------------------------------------------ */

function SidebarSkeleton(): ReactNode {
  const groups = [3, 4, 3, 2, 2, 4, 5]; // items per org/cluster group

  return (
    <aside
      className="as-shell-sidebar"
      aria-label="Loading navigation"
      style={{ padding: "12px 10px", overflow: "hidden" } as CSSProperties}
    >
      {groups.map((count, g) => (
        <div key={g} style={{ marginBottom: 20 }}>
          <Skeleton width={60} height={10} />
          <div style={{ marginTop: 8 }}>
            {Array.from({ length: count }).map((_, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 0",
                  opacity: 0.5 + (i === 0 ? 0.3 : 0),
                }}
              >
                <Skeleton width={18} height={18} rounded />
                <Skeleton width={`${50 + (i * 10) % 30}%`} height={11} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/*  Content area skeleton                                              */
/* ------------------------------------------------------------------ */

function ContentSkeleton(): ReactNode {
  return (
    <main className="as-shell-main" style={{ padding: "24px 32px" }}>
      {/* Eyebrow + title */}
      <Skeleton width={160} height={11} />
      <div style={{ marginTop: 8, marginBottom: 16 }}>
        <Skeleton width="45%" height={26} />
      </div>
      <Skeleton width="70%" height={13} />

      {/* Card grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 12,
          marginTop: 28,
        }}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            style={{
              padding: 16,
              border: "1px solid var(--as-line)",
              borderRadius: "var(--as-radius-md)",
            }}
          >
            <Skeleton width="50%" height={10} />
            <div style={{ marginTop: 8 }}>
              <Skeleton width="40%" height={22} />
            </div>
            <div style={{ marginTop: 12 }}>
              <Skeleton width="100%" height={48} />
            </div>
          </div>
        ))}
      </div>

      {/* Wider content block */}
      <div
        style={{
          marginTop: 24,
          padding: 16,
          border: "1px solid var(--as-line)",
          borderRadius: "var(--as-radius-md)",
        }}
      >
        <Skeleton width="30%" height={14} />
        <div style={{ marginTop: 12 }}>
          <Skeleton width="100%" height={72} />
        </div>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  LoadingShell — assembles the three regions in a CSS grid           */
/* ------------------------------------------------------------------ */

export function LoadingShell({
  scope = "org",
}: LoadingShellProps): ReactNode {
  return (
    <div className="as-shell">
      <TopbarSkeleton />
      {scope === "cluster" ? <SidebarSkeleton /> : <SidebarSkeleton />}
      <ContentSkeleton />
    </div>
  );
}

export default LoadingShell;
