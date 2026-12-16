import type { AppUser } from "@/types/owner-users";
import { lastActive } from "./owner-stages";

export { lastActive };

// The founders console's Users page: the activation funnel and totals, worked out from the list.
// Pure, so it's tested without a database.

const DAY = 86_400_000;

export type FunnelStep = { key: string; label: string; count: number; share: number };

export type UsersSummary = {
  total: number;
  newThisWeek: number;
  /** Signed in or sent something in the last 7 days. */
  activeThisWeek: number;
  funnel: FunnelStep[];
  totals: { sent: number; safeSends: number; cancelled: number; caught: number; checks: number };
};

const within = (iso: string | null, days: number, now: number) =>
  iso !== null && now - Date.parse(iso) <= days * DAY;

export function summarizeUsers(users: AppUser[], now = Date.now()): UsersSummary {
  const total = users.length;
  const step = (key: string, label: string, test: (u: AppUser) => boolean): FunnelStep => {
    const count = users.filter(test).length;
    return { key, label, count, share: total ? count / total : 0 };
  };
  const sum = (pick: (u: AppUser) => number) => users.reduce((n, u) => n + pick(u), 0);
  return {
    total,
    newThisWeek: users.filter((u) => within(u.signedUpAt, 7, now)).length,
    activeThisWeek: users.filter((u) => within(lastActive(u), 7, now)).length,
    funnel: [
      step("signed_up", "Signed up", () => true),
      step("onboarded", "Finished the tour", (u) => u.onboardedAt !== null),
      step("gmail", "Connected Gmail", (u) => u.gmail !== null && u.gmailStatus === "active"),
      step("sent", "Sent an email", (u) => u.emailsSent > 0),
      step("safe_send", "Used Safe Send", (u) => u.safeSends > 0),
      step("repeat", "Sent 5+ emails", (u) => u.emailsSent >= 5),
    ],
    totals: {
      sent: sum((u) => u.emailsSent),
      safeSends: sum((u) => u.safeSends),
      cancelled: sum((u) => u.emailsCancelled),
      caught: sum((u) => u.mistakesCaught),
      checks: sum((u) => u.checksRun),
    },
  };
}
