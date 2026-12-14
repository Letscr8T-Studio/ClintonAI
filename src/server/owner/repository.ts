import "server-only";
import type { AppStats, AppUser, SentDay } from "@/types/owner-users";
import { getSupabaseAdmin } from "@/server/supabase";

// Founders console data about app users. Service role: callers must have
// passed requireAdmin() first. Counts and dates only, from owner_users().

/** Emails sent per Lagos day since `since`, for the Overview charts. */
export async function listSentDaily(since: Date): Promise<SentDay[]> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_sent_daily", { p_since: since.toISOString() });
  if (error) throw new Error(`Could not load sending activity: ${error.message}`);
  return (data ?? []).map((r) => ({ day: r.day, sent: r.emails_sent, safeSends: r.safe_sends }));
}

/** Safe Send reach and opens, and what the AI check flagged and people fixed. */
export async function getAppStats(): Promise<AppStats> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_app_stats");
  if (error) throw new Error(`Could not load app stats: ${error.message}`);
  const r = data?.[0];
  return {
    safeSendPeople: r?.safe_send_people ?? 0,
    safeSendOpened: r?.safe_send_opened ?? 0,
    checksRun: r?.checks_run ?? 0,
    checksFlagging: r?.checks_flagging ?? 0,
    findingsFlagged: r?.findings_flagged ?? 0,
    findingsFixed: r?.findings_fixed ?? 0,
    findingsDismissed: r?.findings_dismissed ?? 0,
  };
}

export async function listAppUsers(): Promise<AppUser[]> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_users");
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
    emailsSent: r.emails_sent,
    emailsCancelled: r.emails_cancelled,
    safeSends: r.safe_sends,
    withdrawn: r.withdrawn,
    checksRun: r.checks_run,
    mistakesCaught: r.mistakes_caught,
    firstSentAt: r.first_sent_at,
    lastSentAt: r.last_sent_at,
    hasBrand: r.has_brand,
    hasSignature: r.has_signature,
    plan: r.plan,
    planUntil: r.plan_until,
    planNote: r.plan_note,
  }));
}
