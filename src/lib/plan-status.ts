import { currentPlan, PAID_STATUSES, type Plan } from "./plans";

// What Settings says about someone's plan: where it comes from (paid, a founder's pass, or Free)
// and the dates that matter. Pure, from the profile row.

export type PlanRow = {
  plan: string;
  plan_until: string | null;
  plan_note: string | null;
  billing_plan: string | null;
  billing_status: string | null;
  billing_period_end: string | null;
  billing_cancel_at_period_end: boolean;
};

export type PlanStatus = {
  plan: Plan;
  source: "paid" | "pass" | "free";
  /** Paid: the next charge, unless it's cancelling. */
  renewsOn: string | null;
  /** Paid and cancelling: the day Pro ends. */
  endsOn: string | null;
  pastDue: boolean;
  passUntil: string | null;
  passNote: string | null;
};

export function planStatus(row: PlanRow, now: Date = new Date()): PlanStatus {
  const plan = currentPlan(
    {
      plan: row.plan,
      planUntil: row.plan_until,
      billingPlan: row.billing_plan,
      billingStatus: row.billing_status,
    },
    now,
  );
  const paid = (PAID_STATUSES as readonly string[]).includes(row.billing_status ?? "") && !!row.billing_plan;
  const source = paid ? "paid" : plan === "free" ? "free" : "pass";
  return {
    plan,
    source,
    renewsOn: paid && !row.billing_cancel_at_period_end ? row.billing_period_end : null,
    endsOn: paid && row.billing_cancel_at_period_end ? row.billing_period_end : null,
    pastDue: paid && row.billing_status === "past_due",
    passUntil: source === "pass" ? row.plan_until : null,
    passNote: source === "pass" ? row.plan_note : null,
  };
}

/** "14 January 2027", for renewal and end dates. */
export function formatPlanDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
