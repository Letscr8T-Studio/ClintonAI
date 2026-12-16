import "server-only";
import type { ActiveWeek, AppStats, DailyRow, RecentEvent, RecentKind, SentDay } from "@/types/owner-users";
import { getSupabaseAdmin } from "@/server/supabase";

// Founders console: app activity over time, the activity feed and app-wide totals. Service role:
// callers must have passed requireAdmin() first. Kinds, counts and dates only.

const failed = (what: string, message: string) => new Error(`Could not load ${what}: ${message}`);

/** Emails sent per Lagos day since `since`. */
export async function listSentDaily(since: Date): Promise<SentDay[]> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_sent_daily", { p_since: since.toISOString() });
  if (error) throw failed("sending activity", error.message);
  return (data ?? []).map((r) => ({ day: r.day, sent: r.emails_sent, safeSends: r.safe_sends }));
}

/** Every Lagos day since `since`, with sign-ups, sending, checks and active people. */
export async function listDaily(since: Date): Promise<DailyRow[]> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_daily", { p_since: since.toISOString() });
  if (error) throw failed("daily numbers", error.message);
  return (data ?? []).map((r) => ({
    day: r.day,
    signups: r.signups,
    gmailConnected: r.gmail_connected,
    sent: r.emails_sent,
    safeSends: r.safe_sends,
    viaExtension: r.via_extension,
    cancelled: r.cancelled,
    withdrawn: r.withdrawn,
    checks: r.checks,
    activeUsers: r.active_users,
  }));
}

export async function listActiveWeeks(): Promise<ActiveWeek[]> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_active_weeks");
  if (error) throw failed("weekly activity", error.message);
  return (data ?? []).map((r) => ({ userId: r.user_id, week: r.week }));
}

export async function listRecent(limit = 30): Promise<RecentEvent[]> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_recent", { p_limit: limit });
  if (error) throw failed("recent activity", error.message);
  return (data ?? []).map((r) => ({
    at: r.at,
    userId: r.user_id,
    email: r.email,
    name: r.name,
    kind: r.kind as RecentKind,
    safeSend: r.safe_send,
    via: r.via,
  }));
}

/** Safe Send reach and opens, and what the AI check flagged and people fixed. */
export async function getAppStats(): Promise<AppStats> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_app_stats");
  if (error) throw failed("app stats", error.message);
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
