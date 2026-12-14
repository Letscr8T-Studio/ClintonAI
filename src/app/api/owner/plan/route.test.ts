// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest } from "@/test/fixtures";
import { POST } from "./route";

const m = vi.hoisted(() => ({ access: vi.fn(), log: vi.fn(), set: vi.fn() }));
vi.mock("@/server/auth/admin", () => ({ getAdminAccess: m.access, logAdminAccess: m.log }));
vi.mock("@/server/owner/plans", () => ({ setPlan: m.set }));

const USER = "11111111-1111-4111-8111-111111111111";
const call = (body: unknown) => POST(jsonRequest("http://localhost/api/owner/plan", body));

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.access.mockResolvedValue({ kind: "ok", user: { id: "admin", email: "f@x.co" } });
  m.set.mockResolvedValue(true);
});

describe("POST /api/owner/plan", () => {
  it("gives Pro for a number of days, with a note, and logs it", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-14T00:00:00Z") });
    const res = await call({ userId: USER, plan: "pro", days: 30, note: "Team member" });
    vi.useRealTimers();
    expect(res.status).toBe(200);
    expect(m.set).toHaveBeenCalledWith(USER, "pro", new Date("2027-01-13T00:00:00Z"), "Team member");
    expect(m.log).toHaveBeenCalledWith("admin", `set plan pro for ${USER}`);
  });

  it("gives a plan with no end, and puts someone back on Free without a date or note", async () => {
    await call({ userId: USER, plan: "business", days: null, note: "" });
    expect(m.set).toHaveBeenLastCalledWith(USER, "business", null, null);
    await call({ userId: USER, plan: "free", days: 30, note: "ignored" });
    expect(m.set).toHaveBeenLastCalledWith(USER, "free", null, null);
  });

  it("refuses anyone who isn't a founder with their second step", async () => {
    m.access.mockResolvedValue({ kind: "verify", user: { id: "admin", email: null } });
    expect((await call({ userId: USER, plan: "pro", days: null })).status).toBe(401);
    expect(m.set).not.toHaveBeenCalled();
  });

  it("rejects unknown plans and users", async () => {
    expect((await call({ userId: USER, plan: "gold", days: null })).status).toBe(400);
    expect((await call({ userId: "nope", plan: "pro", days: null })).status).toBe(400);
    m.set.mockResolvedValue(false);
    expect((await call({ userId: USER, plan: "pro", days: null })).status).toBe(404);
  });
});
