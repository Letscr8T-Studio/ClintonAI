import "server-only";
import type { AppUser } from "@/types/owner-users";
import { getSupabaseAdmin } from "@/server/supabase";
import { accountKey } from "@/server/usage/service";

// Founders console: everyone who signed up. Service role: callers must have passed
// requireAdmin() first. Counts and dates only, from owner_users(), never email content.

type Usage = AppUser["usage"];
const noUsage = (): Usage => ({ safe_send: 0, check: 0, rewrite: 0 });

/** This month's counted uses per hashed account (UTC month, as usage_take() counts). */
async function usageByKey(now: Date): Promise<Map<string, Usage>> {
  const period = `${now.toISOString().slice(0, 7)}-01`;
  const { data, error } = await getSupabaseAdmin().rpc("owner_usage", { p_period: period });
  if (error) throw new Error(`Could not load usage: ${error.message}`);
  const byKey = new Map<string, Usage>();
  for (const r of data ?? []) {
    const usage = byKey.get(r.account_key) ?? noUsage();
    if (r.kind === "safe_send" || r.kind === "check" || r.kind === "rewrite") usage[r.kind] = r.used;
    byKey.set(r.account_key, usage);
  }
  return byKey;
}

export async function listAppUsers(now = new Date()): Promise<AppUser[]> {
  const [{ data, error }, usage] = await Promise.all([
    getSupabaseAdmin().rpc("owner_users"),
    usageByKey(now).catch((e: unknown) => {
      console.error("Console usage unavailable", e instanceof Error ? e.message : e);
      return new Map<string, Usage>();
    }),
  ]);
  if (error) throw new Error(`Could not load app users: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.user_id,
    email: r.email,
    name: r.name,
    signedUpAt: r.signed_up_at,
    lastSignInAt: r.last_sign_in_at,
    onboardedAt: r.onboarded_at,
    gmail: r.gmail,
    gmailStatus: r.gmail_status,
    gmailConnectedAt: r.gmail_connected_at,
    emailsSent: r.emails_sent,
    emailsCancelled: r.emails_cancelled,
    emailsFailed: r.emails_failed,
    emailsWaiting: r.emails_waiting,
    safeSends: r.safe_sends,
    withdrawn: r.withdrawn,
    scheduled: r.scheduled,
    tracked: r.tracked,
    viaExtension: r.via_extension,
    checksRun: r.checks_run,
    mistakesCaught: r.mistakes_caught,
    firstSentAt: r.first_sent_at,
    lastSentAt: r.last_sent_at,
    lastCheckAt: r.last_check_at,
    extensionSeenAt: r.extension_seen_at,
    hasBrand: r.has_brand,
    hasSignature: r.has_signature,
    plan: r.plan,
    planUntil: r.plan_until,
    planNote: r.plan_note,
    billingPlan: r.billing_plan,
    billingStatus: r.billing_status,
    billingPeriodEnd: r.billing_period_end,
    billingCancelAtPeriodEnd: r.billing_cancel_at_period_end,
    usage: usage.get(accountKey({ id: r.user_id, email: r.email })) ?? noUsage(),
  }));
}

/** One person, for their page. Null when there's no such user. */
export async function getAppUser(id: string): Promise<AppUser | null> {
  return (await listAppUsers()).find((u) => u.id === id) ?? null;
}
