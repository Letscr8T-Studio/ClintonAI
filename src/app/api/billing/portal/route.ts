import { billingRoute } from "@/server/billing/respond";
import { openPortal } from "@/server/billing/service";

// POST /api/billing/portal: Bachs's billing page for this account (card, invoices).
export async function POST() {
  return billingRoute(openPortal);
}
