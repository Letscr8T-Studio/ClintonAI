import "server-only";
import { getSupabaseAdmin } from "@/server/supabase";
import type { PlanRow } from "@/lib/plan-status";
import type { BachsSubscription } from "./bachs";

// Billing state on profiles, and webhook events already handled. Service role: users have no
// grant on these columns or that table (supabase/migrations/20261214120000_billing.sql).

export type Billing = {
  customerId: string | null;
  plan: string | null;
  status: string | null;
  subscriptionId: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
};

export async function getBilling(userId: string): Promise<Billing> {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select(
      "bachs_customer_id, billing_plan, billing_status, billing_subscription_id, billing_period_end, billing_cancel_at_period_end",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load billing: ${error.message}`);
  return {
    customerId: data?.bachs_customer_id ?? null,
    plan: data?.billing_plan ?? null,
    status: data?.billing_status ?? null,
    subscriptionId: data?.billing_subscription_id ?? null,
    periodEnd: data?.billing_period_end ?? null,
    cancelAtPeriodEnd: data?.billing_cancel_at_period_end ?? false,
  };
}

export async function saveCustomerId(userId: string, customerId: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("profiles")
    .update({ bachs_customer_id: customerId })
    .eq("user_id", userId);
  if (error) throw new Error(`Could not save the Bachs customer: ${error.message}`);
}

export async function userIdForCustomer(customerId: string): Promise<string | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("user_id")
    .eq("bachs_customer_id", customerId)
    .maybeSingle();
  if (error) throw new Error(`Could not find the Bachs customer: ${error.message}`);
  return data?.user_id ?? null;
}

/** The subscription that decides the plan, or null for none (back to Free, or a pass). */
export async function saveSubscription(userId: string, sub: BachsSubscription | null): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("profiles")
    .update({
      billing_plan: sub ? "pro" : null,
      billing_status: sub?.status ?? null,
      billing_subscription_id: sub?.id ?? null,
      billing_period_end: sub?.currentPeriodEnd ?? null,
      billing_cancel_at_period_end: sub?.cancelAtPeriodEnd ?? false,
      billing_updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
  if (error) throw new Error(`Could not save the subscription: ${error.message}`);
}

/** Records a webhook event. False if it was handled before (Bachs delivers at least once). */
export async function recordEvent(id: string, type: string): Promise<boolean> {
  const { error } = await getSupabaseAdmin().from("billing_events").insert({ id, type });
  if (!error) return true;
  if (error.code === "23505") return false;
  throw new Error(`Could not record the billing event: ${error.message}`);
}

export async function forgetEvent(id: string): Promise<void> {
  await getSupabaseAdmin().from("billing_events").delete().eq("id", id);
}

/** Everything Settings needs to say where the plan comes from (src/lib/plan-status.ts). */
export async function getPlanRow(userId: string): Promise<PlanRow | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select(
      "plan, plan_until, plan_note, billing_plan, billing_status, billing_period_end, billing_cancel_at_period_end",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load the plan: ${error.message}`);
  return data;
}
