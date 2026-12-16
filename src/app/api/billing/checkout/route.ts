import { getProfile } from "@/server/profiles/repository";
import { billingRoute } from "@/server/billing/respond";
import { startCheckout } from "@/server/billing/service";

// POST /api/billing/checkout: a Bachs checkout page for Pro ($9 a month, US dollars). The browser
// goes there; Bachs sends the user back to Settings.
export async function POST() {
  return billingRoute(async (user) => {
    const profile = await getProfile(user.id).catch(() => null);
    return startCheckout(user, profile?.display_name ?? null);
  });
}
