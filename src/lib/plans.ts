// Plans and their monthly limits (docs/decisions.md, 2026-12-14). Pure, so the server enforces
// them and the UI shows them from the same numbers.

export const PLANS = ["free", "pro", "business"] as const;
export type Plan = (typeof PLANS)[number];

/** What is counted each month. A checked email is one draft, however many times it's re-checked. */
export const USAGE_KINDS = ["safe_send", "check", "rewrite"] as const;
export type UsageKind = (typeof USAGE_KINDS)[number];

/** Free is limited; paid plans are "unlimited" with a fair-use ceiling nobody normal reaches. */
export const PLAN_LIMITS: Record<Plan, Record<UsageKind, number>> = {
  free: { safe_send: 3, check: 20, rewrite: 10 },
  pro: { safe_send: 3000, check: 3000, rewrite: 1000 },
  business: { safe_send: 3000, check: 3000, rewrite: 1000 },
};

/** Pro's price in US dollars a month, the only currency (Bachs). */
export const PRO_MONTHLY_USD = 9;

/** Paid limits are fair-use ceilings, shown as "Unlimited". */
export const isUnlimited = (plan: Plan) => plan !== "free";

export function toPlan(value: unknown): Plan {
  return PLANS.includes(value as Plan) ? (value as Plan) : "free";
}

/** A given plan counts until `until` (null: no end); after it the account is Free again. */
export function effectivePlan(plan: unknown, until: string | null, now: Date = new Date()): Plan {
  if (until && Date.parse(until) <= now.getTime()) return "free";
  return toPlan(plan);
}

/** Bachs subscription statuses that still count as paid (past_due: Bachs is retrying the card). */
export const PAID_STATUSES = ["active", "trialing", "past_due"] as const;

export type PlanSources = {
  plan: unknown;
  planUntil: string | null;
  billingPlan: string | null;
  billingStatus: string | null;
};

/** The plan in force: a paid subscription first, then a founder's pass, then Free. */
export function currentPlan(s: PlanSources, now: Date = new Date()): Plan {
  const paid = (PAID_STATUSES as readonly string[]).includes(s.billingStatus ?? "");
  if (paid && s.billingPlan) return toPlan(s.billingPlan);
  return effectivePlan(s.plan, s.planUntil, now);
}

export function limitFor(plan: Plan, kind: UsageKind): number {
  return PLAN_LIMITS[plan][kind];
}

/** When this month's counts start again: the 1st of next month, UTC (as the database counts). */
export function nextReset(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

/** "1 January", for "They come back on 1 January." */
export function formatReset(now: Date = new Date()): string {
  return nextReset(now).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

/**
 * What makes two AI checks the same "checked email": the same recipients on the same day. The
 * extension re-checks as you type; that stays one email. Never the text (trust rule 6).
 */
export function checkRefSource(to: string[], now: Date = new Date()): string {
  const people = [...new Set(to.map((a) => a.trim().toLowerCase()))].sort().join(",");
  return `${people}|${now.toISOString().slice(0, 10)}`;
}
