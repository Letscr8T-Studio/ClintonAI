// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { accountKey, getUsageReport, takeAllowance } from "./service";

const m = vi.hoisted(() => ({ plan: vi.fn(), take: vi.fn(), summary: vi.fn() }));
vi.mock("./repository", () => ({ getPlan: m.plan, takeUsage: m.take, usageSummary: m.summary }));

const user = { id: "u1", email: "Ada@Example.com " };

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.plan.mockResolvedValue("free");
});

describe("usage service", () => {
  it("keys usage on the hashed sign-in email, so a new account with the same Google keeps the count", () => {
    expect(accountKey(user)).toBe(accountKey({ id: "u2", email: "ada@example.com" }));
    expect(accountKey(user)).toMatch(/^[0-9a-f]{64}$/);
    expect(accountKey(user)).not.toContain("ada");
  });

  it("asks for the plan's limit, and makes repeats of the same thing share one ref", async () => {
    m.take.mockResolvedValue({ allowed: true, used: 1 });
    await takeAllowance(user, "check", "a@x.co|2026-12-14");
    await takeAllowance(user, "check", "a@x.co|2026-12-14");
    const [first, second] = m.take.mock.calls;
    expect(first![3]).toBe(20);
    expect(first![2]).toBe(second![2]);
    await takeAllowance(user, "rewrite");
    await takeAllowance(user, "rewrite");
    expect(m.take.mock.calls[2]![2]).not.toBe(m.take.mock.calls[3]![2]);
  });

  it("refuses over the limit, and fails open when the database is down", async () => {
    m.take.mockResolvedValue({ allowed: false, used: 3 });
    expect(await takeAllowance(user, "safe_send")).toEqual({
      allowed: false,
      used: 3,
      limit: 3,
      plan: "free",
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.take.mockRejectedValue(new Error("down"));
    expect((await takeAllowance(user, "safe_send")).allowed).toBe(true);
  });

  it("reports this month's counts against the plan's limits", async () => {
    m.plan.mockResolvedValue("pro");
    m.summary.mockResolvedValue({ rewrite: 4 });
    expect(await getUsageReport(user)).toEqual({
      plan: "pro",
      items: [
        { kind: "safe_send", used: 0, limit: 3000 },
        { kind: "check", used: 0, limit: 3000 },
        { kind: "rewrite", used: 4, limit: 1000 },
      ],
    });
  });
});
