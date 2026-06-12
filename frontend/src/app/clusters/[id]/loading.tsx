/**
 * Cluster loading shell — streamed while any cluster sub-route
 * (metrics, query-stats, replication, backups, …) hydrates.
 *
 * Matches the visual weight of ClusterShell so there is no layout
 * shift when the real page replaces this placeholder.
 */

import { LoadingShell } from "@/components/loading/LoadingShell";

export default function ClusterLoading(): React.ReactElement {
  return <LoadingShell scope="cluster" />;
}
