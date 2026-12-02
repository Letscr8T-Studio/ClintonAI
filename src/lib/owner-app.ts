import { DAY_MS, lagosDay } from "@/lib/time";
import type { AppStats, AppUser, SentDay } from "@/types/owner-users";
import type { Range } from "@/types/waitlist";

// The founders console Overview for the app: headline numbers, rates and daily series. Pure, so
// it's tested without a database. Days are Lagos calendar days, like the rest of the console.

export type DayCount = { day: string; count: number };
export type Series = { daily: DayCount[]; total: number; prev: number };

export type AppOverview = {
  users: { total: number; today: number; week: number; active: number; cumulative: number[] };
  gmail: { connected: number; share: number };
  sending: { total: number; week: number; senders: number };
  safeSend: { sent: number; people: number; opened: number; openRate: number; withdrawn: number };
  checks: { run: number; flagging: number; flagged: number; fixed: number; fixRate: number };
  /** Emails cancelled in the Outbox before they left: Smart Delay doing its job. */
  cancelled: number;
  newUsers: Series;
  emailsSent: Series;
};

const rate = (part: number, whole: number) => (whole ? Math.round((100 * part) / whole) : 0);

/** The last `n` Lagos days, oldest first (Lagos has no daylight saving, so 24h steps are exact). */
export function lastDays(n: number, now: number): string[] {
  return Array.from({ length: n }, (_, i) => lagosDay(new Date(now - (n - 1 - i) * DAY_MS)));
}

/** Counts per day over `range` days, with the total and the range before it for comparison. */
export function series(perDay: Map<string, number>, range: Range, now: number): Series {
  const days = lastDays(range * 2, now);
  const count = (d: string) => perDay.get(d) ?? 0;
  const sum = (ds: string[]) => ds.reduce((n, d) => n + count(d), 0);
  return {
    daily: days.slice(range).map((day) => ({ day, count: count(day) })),
    total: sum(days.slice(range)),
    prev: sum(days.slice(0, range)),
  };
}

const within = (iso: string | null, days: number, now: number) =>
  iso !== null && now - Date.parse(iso) <= days * DAY_MS;

export function buildAppOverview(
  users: AppUser[],
  sent: SentDay[],
  stats: AppStats,
  range: Range,
  now = Date.now(),
): AppOverview {
  const joined = new Map<string, number>();
  for (const u of users) joined.set(lagosDay(u.signedUpAt), (joined.get(lagosDay(u.signedUpAt)) ?? 0) + 1);
  const sentPerDay = new Map(sent.map((d) => [d.day, d.sent]));
  const today = lagosDay(new Date(now));
  const week = lastDays(7, now);
  const k30 = lastDays(30, now);
  let running = users.length - k30.reduce((n, d) => n + (joined.get(d) ?? 0), 0);

  const sum = (pick: (u: AppUser) => number) => users.reduce((n, u) => n + pick(u), 0);
  const connected = users.filter((u) => u.gmail !== null && u.gmailStatus === "active").length;
  const fixed = stats.findingsFixed;

  return {
    users: {
      total: users.length,
      today: joined.get(today) ?? 0,
      week: week.reduce((n, d) => n + (joined.get(d) ?? 0), 0),
      active: users.filter((u) => within(u.lastSignInAt, 7, now) || within(u.lastSentAt, 7, now)).length,
      cumulative: k30.map((d) => (running += joined.get(d) ?? 0)),
    },
    gmail: { connected, share: rate(connected, users.length) },
    sending: {
      total: sum((u) => u.emailsSent),
      week: week.reduce((n, d) => n + (sentPerDay.get(d) ?? 0), 0),
      senders: users.filter((u) => u.emailsSent > 0).length,
    },
    safeSend: {
      sent: sum((u) => u.safeSends),
      people: stats.safeSendPeople,
      opened: stats.safeSendOpened,
      openRate: rate(stats.safeSendOpened, stats.safeSendPeople),
      withdrawn: sum((u) => u.withdrawn),
    },
    checks: {
      run: stats.checksRun,
      flagging: stats.checksFlagging,
      flagged: stats.findingsFlagged,
      fixed,
      fixRate: rate(fixed, fixed + stats.findingsDismissed),
    },
    cancelled: sum((u) => u.emailsCancelled),
    newUsers: series(joined, range, now),
    emailsSent: series(sentPerDay, range, now),
  };
}
