import { describe, expect, it } from "vitest";
import { formatPlanDate, planStatus, type PlanRow } from "./plan-status";

const now = new Date("2026-12-14T10:00:00Z");
const free: PlanRow = {
  plan: "free",
  plan_until: null,
  plan_note: null,
  billing_plan: null,
  billing_status: null,
  billing_period_end: null,
  billing_cancel_at_period_end: false,
};

describe("planStatus", () => {
  it("is Free with nothing paid or given", () => {
    expect(planStatus(free, now)).toMatchObject({ plan: "free", source: "free", renewsOn: null });
  });

  it("shows when a paid plan renews, or ends once cancelled, and a failed payment", () => {
    const paid = {
      ...free,
      billing_plan: "pro",
      billing_status: "active",
      billing_period_end: "2027-01-14T00:00:00Z",
    };
    expect(planStatus(paid, now)).toMatchObject({
      plan: "pro",
      source: "paid",
      renewsOn: "2027-01-14T00:00:00Z",
    });
    expect(planStatus({ ...paid, billing_cancel_at_period_end: true }, now)).toMatchObject({
      renewsOn: null,
      endsOn: "2027-01-14T00:00:00Z",
    });
    expect(planStatus({ ...paid, billing_status: "past_due" }, now).pastDue).toBe(true);
  });

  it("shows a founder's pass and its note, and nothing once it has ended", () => {
    const pass = { ...free, plan: "pro", plan_until: "2027-02-01T00:00:00Z", plan_note: "Team member" };
    expect(planStatus(pass, now)).toMatchObject({
      source: "pass",
      passUntil: pass.plan_until,
      passNote: "Team member",
    });
    expect(planStatus({ ...pass, plan_until: "2026-12-01T00:00:00Z" }, now).source).toBe("free");
  });

  it("formats renewal dates in words", () => {
    expect(formatPlanDate("2027-01-14T00:00:00Z")).toBe("14 January 2027");
  });
});
