import { describe, expect, it } from "vitest";
import {
  checkRefSource,
  currentPlan,
  effectivePlan,
  formatReset,
  isUnlimited,
  limitFor,
  nextReset,
  toPlan,
} from "./plans";

describe("plans", () => {
  it("gives Free the agreed limits and paid plans a fair-use ceiling", () => {
    expect(limitFor("free", "safe_send")).toBe(3);
    expect(limitFor("free", "check")).toBe(20);
    expect(limitFor("free", "rewrite")).toBe(10);
    expect(limitFor("pro", "rewrite")).toBe(1000);
    expect(isUnlimited("free")).toBe(false);
    expect(isUnlimited("business")).toBe(true);
  });

  it("treats anything unknown as Free", () => {
    expect(toPlan("pro")).toBe("pro");
    expect(toPlan("enterprise")).toBe("free");
    expect(toPlan(null)).toBe("free");
  });

  it("ends a pass at its end date, and keeps one with no end", () => {
    const now = new Date("2026-12-14T10:00:00Z");
    expect(effectivePlan("pro", "2027-01-14T00:00:00Z", now)).toBe("pro");
    expect(effectivePlan("pro", "2026-12-01T00:00:00Z", now)).toBe("free");
    expect(effectivePlan("business", null, now)).toBe("business");
  });

  it("puts a paid subscription before a pass, and stops counting it once cancelled", () => {
    const base = { plan: "free", planUntil: null, billingPlan: "pro", billingStatus: "active" };
    expect(currentPlan(base)).toBe("pro");
    expect(currentPlan({ ...base, billingStatus: "past_due" })).toBe("pro");
    expect(currentPlan({ ...base, billingStatus: "canceled" })).toBe("free");
    expect(currentPlan({ ...base, billingStatus: "canceled", plan: "business", planUntil: null })).toBe(
      "business",
    );
  });

  it("resets on the 1st of next month, also across the year end", () => {
    expect(nextReset(new Date("2026-12-14T10:00:00Z")).toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(formatReset(new Date("2027-02-28T23:00:00Z"))).toBe("1 March");
  });

  it("counts the same recipients on the same day as one checked email", () => {
    const day = new Date("2026-12-14T09:00:00Z");
    expect(checkRefSource(["B@x.co", "a@x.co "], day)).toBe(checkRefSource(["a@x.co", "b@x.co"], day));
    expect(checkRefSource(["a@x.co"], day)).not.toBe(
      checkRefSource(["a@x.co"], new Date("2026-12-15T09:00:00Z")),
    );
    expect(checkRefSource(["a@x.co"], day)).not.toContain("hello");
  });
});
