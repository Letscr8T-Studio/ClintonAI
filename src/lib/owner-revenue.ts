import type { AppUser } from "@/types/owner-users";
import {
  currentPlan,
  PAID_STATUSES,
  PLAN_LIMITS,
  PRO_MONTHLY_USD,
  USAGE_KINDS,
  type UsageKind,
} from "./plans";

// Founders console → Revenue: who pays, what it adds up to, passes given, and Free users who hit a
// monthly limit (the likeliest to upgrade). Pure.

export type Lead = { user: AppUser; full: UsageKind[]; near: UsageKind[] };

export type Revenue = {
  paying: AppUser[];
  /** Monthly recurring revenue in US dollars: paid Pro subscriptions still renewing or retrying. */
  mrr: number;
  cancelling: AppUser[];
  pastDue: AppUser[];
  passes: AppUser[];
  /** Free users at a limit this month, then those at 80% or more. */
  leads: Lead[];
};

export const isPaid = (u: AppUser) =>
  (PAID_STATUSES as readonly string[]).includes(u.billingStatus ?? "") && !!u.billingPlan;

export function buildRevenue(users: AppUser[], now: number): Revenue {
  const at = new Date(now);
  const paying = users.filter(isPaid);
  const renewing = paying.filter((u) => !u.billingCancelAtPeriodEnd);
  const passes = users.filter(
    (u) =>
      !isPaid(u) &&
      currentPlan({ plan: u.plan, planUntil: u.planUntil, billingPlan: null, billingStatus: null }, at) !==
        "free",
  );
  const free = users.filter((u) => !isPaid(u) && !passes.includes(u));
  const leads = free
    .map((u) => {
      const share = (k: UsageKind) => u.usage[k] / PLAN_LIMITS.free[k];
      return {
        user: u,
        full: USAGE_KINDS.filter((k) => share(k) >= 1),
        near: USAGE_KINDS.filter((k) => share(k) >= 0.8 && share(k) < 1),
      };
    })
    .filter((l) => l.full.length || l.near.length)
    .sort((a, b) => b.full.length - a.full.length || b.near.length - a.near.length);
  return {
    paying,
    mrr: renewing.length * PRO_MONTHLY_USD,
    cancelling: paying.filter((u) => u.billingCancelAtPeriodEnd),
    pastDue: paying.filter((u) => u.billingStatus === "past_due"),
    passes,
    leads,
  };
}

/** "Paying", with what's wrong if anything: for the plan cell. Null for anyone not paying. */
export function paidLabel(u: AppUser): string | null {
  if (!isPaid(u)) return null;
  if (u.billingStatus === "past_due") return "Paying · payment failing";
  return u.billingCancelAtPeriodEnd ? "Paying · cancelling" : `Paying · $${PRO_MONTHLY_USD}/mo`;
}
