/**
 * Dashboard loading shell — streamed while the org dashboard page
 * hydrates. Mirrors the OrgShell layout so no CLS on swap.
 */

import { LoadingShell } from "@/components/loading/LoadingShell";

export default function DashboardLoading(): React.ReactElement {
  return <LoadingShell scope="org" />;
}
