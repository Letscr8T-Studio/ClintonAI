import "server-only";
import { planStatus, type PlanStatus } from "@/lib/plan-status";
import { PAID_STATUSES } from "@/lib/plans";
import type { CurrentUser } from "@/server/auth/user";
import { getAppUrl, getBillingEnv } from "@/server/env";
import { createBachsClient, type BachsClient, type BachsSubscription } from "./bachs";
import { getBilling, getPlanRow, saveCustomerId, saveSubscription, userIdForCustomer } from "./repository";

// Paid plans: start a checkout, open Bachs's billing page, cancel, and keep our copy of the
// subscription in step with Bachs. Bachs is always asked for the truth (a webhook only says
// "something changed"), so out-of-order or repeated deliveries can't leave a wrong plan.

export class BillingError extends Error {
  constructor(readonly reason: "unavailable" | "already_paid" | "no_subscription" | "no_email") {
    super(reason);
    this.name = "BillingError";
  }
}

function client(): BachsClient {
  const env = getBillingEnv();
  if (!env) throw new BillingError("unavailable");
  return createBachsClient(env);
}

const isPaid = (status: string | null) => (PAID_STATUSES as readonly string[]).includes(status ?? "");

/** The subscription that decides the plan: the newest paid one for Pro, else the newest for Pro. */
export function pickSubscription(subs: BachsSubscription[], productId: string): BachsSubscription | null {
  const pro = subs
    .filter((s) => s.productId === null || s.productId === productId)
    .sort((a, b) => Date.parse(b.createdAt ?? "0") - Date.parse(a.createdAt ?? "0"));
  return pro.find((s) => isPaid(s.status)) ?? pro[0] ?? null;
}

/** Fetches the customer's subscriptions from Bachs and saves the one that counts. */
export async function syncCustomer(customerId: string, bachs: BachsClient = client()): Promise<void> {
  const userId = await userIdForCustomer(customerId);
  if (!userId) return; // Not one of ours (or a sandbox test customer): nothing to update.
  const env = getBillingEnv()!;
  const subs = await bachs.listSubscriptions(customerId);
  await saveSubscription(userId, pickSubscription(subs, env.proProductId));
}

/** After checkout, or when Settings opens: bring this user's plan up to date. */
export async function syncUser(user: CurrentUser): Promise<void> {
  if (!getBillingEnv()) return;
  const { customerId } = await getBilling(user.id);
  if (customerId) await syncCustomer(customerId);
}

/** A Bachs checkout page for Pro, in US dollars. Creates the Bachs customer the first time. */
export async function startCheckout(user: CurrentUser, name: string | null): Promise<string> {
  const bachs = client();
  if (!user.email) throw new BillingError("no_email");
  const billing = await getBilling(user.id);
  // Cancelling at period end is still paid: a second subscription would charge twice.
  if (isPaid(billing.status)) throw new BillingError("already_paid");
  let customerId = billing.customerId;
  if (!customerId) {
    customerId = await bachs.createCustomer({ email: user.email, name, userId: user.id });
    await saveCustomerId(user.id, customerId);
  }
  const settings = `${getAppUrl()}/settings`;
  return bachs.createCheckout({
    customerId,
    userId: user.id,
    successUrl: `${settings}?billing=success#plan`,
    cancelUrl: `${settings}?billing=cancelled#plan`,
  });
}

/** Bachs's billing page for this customer: card, invoices. */
export async function openPortal(user: CurrentUser): Promise<string> {
  const bachs = client();
  const { customerId } = await getBilling(user.id);
  if (!customerId) throw new BillingError("no_subscription");
  return bachs.createPortal(customerId);
}

/** Cancels at the end of the period already paid for; Pro stays until then. */
export async function cancelSubscription(user: CurrentUser): Promise<void> {
  const bachs = client();
  const billing = await getBilling(user.id);
  if (!billing.subscriptionId || !billing.customerId || !isPaid(billing.status))
    throw new BillingError("no_subscription");
  await bachs.cancelAtPeriodEnd(billing.subscriptionId);
  await syncCustomer(billing.customerId, bachs);
}

/**
 * Settings' view of the plan. Back from checkout (`sync`), asks Bachs first so Pro shows at once,
 * even before the webhook lands. Never throws: Settings still opens if Bachs or the DB is down.
 */
export async function loadPlanStatus(user: CurrentUser, sync = false): Promise<PlanStatus | null> {
  try {
    if (sync) await syncUser(user).catch((e) => console.error("[billing] sync failed", e));
    const row = await getPlanRow(user.id);
    return row ? planStatus(row) : null;
  } catch (e) {
    console.error("[billing] could not load the plan", e);
    return null;
  }
}

export const billingEnabled = () => getBillingEnv() !== null;
