import "server-only";
import { currentPlan, type Plan, type UsageKind } from "@/lib/plans";
import { getSupabaseAdmin } from "@/server/supabase";

// Plans and monthly usage. Service role: usage_events and the usage functions are closed to
// users, and the plan column has no user grant (supabase/migrations/20261214100000_usage_limits.sql).

/** The plan in force now: paid, else a pass (until its end date), else Free. */
export async function getPlan(userId: string): Promise<Plan> {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("plan, plan_until, billing_plan, billing_status")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load plan: ${error.message}`);
  return currentPlan({
    plan: data?.plan,
    planUntil: data?.plan_until ?? null,
    billingPlan: data?.billing_plan ?? null,
    billingStatus: data?.billing_status ?? null,
  });
}

/** Counts one use if under the limit (a ref counted already this month is free). */
export async function takeUsage(
  accountKey: string,
  kind: UsageKind,
  ref: string,
  limit: number,
): Promise<{ allowed: boolean; used: number }> {
  const { data, error } = await getSupabaseAdmin().rpc("usage_take", {
    p_account_key: accountKey,
    p_kind: kind,
    p_ref: ref,
    p_limit: limit,
  });
  if (error) throw new Error(`Could not count usage: ${error.message}`);
  const row = data?.[0];
  return { allowed: row?.allowed ?? true, used: row?.used ?? 0 };
}

/** This month's counts per kind. */
export async function usageSummary(accountKey: string): Promise<Partial<Record<UsageKind, number>>> {
  const { data, error } = await getSupabaseAdmin().rpc("usage_summary", { p_account_key: accountKey });
  if (error) throw new Error(`Could not load usage: ${error.message}`);
  return Object.fromEntries((data ?? []).map((r) => [r.kind, r.used]));
}
