/**
 * Billing loading shell — streamed while the billing page hydrates.
 * Mirrors the OrgShell layout so no CLS on swap.
 */

import { LoadingShell } from "@/components/loading/LoadingShell";

export default function BillingLoading(): React.ReactElement {
  return <LoadingShell scope="org" />;
}
