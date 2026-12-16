import { describe, expect, it } from "vitest";
import { makeAppUser as user } from "@/test/owner-fixtures";
import { buildRevenue } from "./owner-revenue";

const NOW = Date.parse("2026-12-16T12:00:00Z");
const paid = { billingPlan: "pro", billingStatus: "active", billingPeriodEnd: "2027-01-16T00:00:00Z" };

describe("buildRevenue", () => {
  it("counts paying people and monthly revenue, leaving out those cancelling", () => {
    const r = buildRevenue(
      [
        user({ id: "a", ...paid }),
        user({ id: "b", ...paid, billingStatus: "past_due" }),
        user({ id: "c", ...paid, billingCancelAtPeriodEnd: true }),
        user({ id: "d", billingPlan: "pro", billingStatus: "canceled" }),
      ],
      NOW,
    );
    expect(r.paying.map((u) => u.id)).toEqual(["a", "b", "c"]);
    expect(r.mrr).toBe(18);
    expect(r.cancelling.map((u) => u.id)).toEqual(["c"]);
    expect(r.pastDue.map((u) => u.id)).toEqual(["b"]);
  });

  it("lists passes still running, and Free people at or near a limit", () => {
    const r = buildRevenue(
      [
        user({ id: "pass", plan: "pro", planUntil: "2027-01-01T00:00:00Z" }),
        user({
          id: "ended",
          plan: "pro",
          planUntil: "2026-12-01T00:00:00Z",
          usage: { safe_send: 3, check: 0, rewrite: 0 },
        }),
        user({ id: "near", usage: { safe_send: 0, check: 17, rewrite: 0 } }),
        user({ id: "calm", usage: { safe_send: 1, check: 2, rewrite: 0 } }),
      ],
      NOW,
    );
    expect(r.passes.map((u) => u.id)).toEqual(["pass"]);
    expect(r.leads.map((l) => [l.user.id, l.full, l.near])).toEqual([
      ["ended", ["safe_send"], []],
      ["near", [], ["check"]],
    ]);
  });
});
