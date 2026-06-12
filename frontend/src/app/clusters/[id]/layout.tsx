/**
 * Cluster layout — wraps every cluster sub-route in `<ClusterShell>`,
 * which renders the cluster sidebar, topbar, and content grid.
 *
 * The `clusterId` is read from the dynamic `[id]` segment and passed
 * to the shell so every sidebar link resolves to a real
 * `/clusters/{id}/{segment}` URL. The shell derives the active
 * sidebar item from the current pathname, so pages don't need to
 * pass an `active` prop.
 *
 * The mere presence of this file still creates the segment-level
 * Suspense boundary so that `loading.tsx` (co-located) can stream
 * a shell immediately while the page chunk loads. The wrapper
 * sits inside the Suspense boundary too — the sidebar/topbar show
 * up the moment the layout chunk arrives, and the page content
 * streams in.
 *
 * See docs/01-app/02-guides/streaming.md in the Next.js source.
 */

import type { ReactNode } from "react";
import { ClusterShell } from "@/components/shells/ClusterShell";

export default async function ClusterLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}): Promise<ReactNode> {
  const { id } = await params;
  const clusterId = id || "acme-prod";
  return <ClusterShell clusterId={clusterId}>{children}</ClusterShell>;
}
