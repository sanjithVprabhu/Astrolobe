/**
 * Compliance loading shell — streamed while the compliance page
 * hydrates. Mirrors the OrgShell layout so no CLS on swap.
 */

import { LoadingShell } from "@/components/loading/LoadingShell";

export default function ComplianceLoading(): React.ReactElement {
  return <LoadingShell scope="org" />;
}
