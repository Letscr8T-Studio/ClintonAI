// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Service from "@/server/billing/service";
import { POST } from "./route";

const m = vi.hoisted(() => ({ user: vi.fn(), start: vi.fn(), profile: vi.fn() }));
vi.mock("@/server/auth/user", () => ({ getCurrentUser: m.user }));
vi.mock("@/server/profiles/repository", () => ({ getProfile: m.profile }));
vi.mock("@/server/billing/service", async (orig) => ({
  ...(await orig<typeof Service>()),
  startCheckout: m.start,
}));

const { BillingError } = await import("@/server/billing/service");
const body = async (res: Response) => res.json();

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.user.mockResolvedValue({ id: "u1", email: "a@x.co" });
  m.profile.mockResolvedValue({ display_name: "Ada" });
  m.start.mockResolvedValue("https://checkout.bachs.io/x");
});

describe("POST /api/billing/checkout", () => {
  it("answers with the Bachs checkout page", async () => {
    const res = await POST();
    expect(await body(res)).toEqual({ ok: true, url: "https://checkout.bachs.io/x" });
    expect(m.start).toHaveBeenCalledWith({ id: "u1", email: "a@x.co" }, "Ada");
  });

  it("needs a signed-in user", async () => {
    m.user.mockResolvedValue(null);
    expect((await POST()).status).toBe(401);
    expect(m.start).not.toHaveBeenCalled();
  });

  it("says plainly when someone is already on Pro or payments are off", async () => {
    m.start.mockRejectedValueOnce(new BillingError("already_paid"));
    const paid = await POST();
    expect(paid.status).toBe(409);
    expect(await body(paid)).toEqual({ ok: false, error: "You're already on Pro." });
    m.start.mockRejectedValueOnce(new BillingError("unavailable"));
    expect((await POST()).status).toBe(503);
  });

  it("hides Bachs's own errors behind a plain message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.start.mockRejectedValue(new Error("Bachs POST /v1/checkout-sessions: 500"));
    const res = await POST();
    expect(res.status).toBe(502);
    expect((await body(res)).error).toMatch(/payment service/);
  });

  it("allows 10 tries a minute", async () => {
    m.user.mockResolvedValue({ id: "busy", email: "b@x.co" });
    for (let i = 0; i < 10; i++) await POST();
    expect((await POST()).status).toBe(429);
  });
});
