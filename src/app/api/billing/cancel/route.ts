import { billingRoute } from "@/server/billing/respond";
import { cancelSubscription } from "@/server/billing/service";

// POST /api/billing/cancel: cancel Pro at the end of the paid period.
export async function POST() {
  return billingRoute(cancelSubscription);
}
