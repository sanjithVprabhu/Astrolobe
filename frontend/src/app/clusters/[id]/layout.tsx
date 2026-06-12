/**
 * Cluster layout — enables streaming via loading.tsx for all cluster
 * sub-routes (metrics, query-stats, replication, backups, …).
 *
 * This is a pass-through layout: each sub-page already wraps its own
 * content in <ClusterShell> so there is nothing to add here. The mere
 * presence of this file creates the segment-level Suspense boundary
 * so that loading.tsx (co-located) can stream a shell immediately
 * while the page chunk loads.
 *
 * See docs/01-app/02-guides/streaming.md in the Next.js source.
 */

import type { ReactNode } from "react";

export default function ClusterLayout({
  children,
}: {
  children: ReactNode;
}): ReactNode {
  return <>{children}</>;
}
