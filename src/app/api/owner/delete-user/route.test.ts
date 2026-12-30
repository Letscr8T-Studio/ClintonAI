// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteUserCopy } from "@/content/owner";
import { jsonRequest } from "@/test/fixtures";
import { POST } from "./route";

const m = vi.hoisted(() => ({ access: vi.fn(), log: vi.fn(), remove: vi.fn() }));
vi.mock("@/server/auth/admin", () => ({ getAdminAccess: m.access, logAdminAccess: m.log }));
vi.mock("@/server/owner/delete-user", () => ({ deleteAppUser: m.remove }));

const USER = "11111111-1111-4111-8111-111111111111";
const call = (body: unknown) => POST(jsonRequest("http://localhost/api/owner/delete-user", body));

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.access.mockResolvedValue({ kind: "ok", user: { id: "admin", email: "f@x.co" } });
  m.remove.mockResolvedValue("deleted");
});

describe("POST /api/owner/delete-user", () => {
  it("deletes the account and logs who did it", async () => {
    expect(await (await call({ userId: USER })).json()).toEqual({ ok: true });
    expect(m.remove).toHaveBeenCalledWith(USER);
    expect(m.log).toHaveBeenCalledWith("admin", `deleted user ${USER}`);
  });

  it("refuses founders, paying users and unknown accounts, without logging", async () => {
    for (const [outcome, status, error] of [
      ["admin", 403, deleteUserCopy.errors.admin],
      ["paying", 409, deleteUserCopy.errors.paying],
      ["not_found", 404, deleteUserCopy.errors.notFound],
    ] as const) {
      m.remove.mockResolvedValue(outcome);
      const res = await call({ userId: USER });
      expect(res.status).toBe(status);
      expect(await res.json()).toEqual({ ok: false, error });
    }
    expect(m.log).not.toHaveBeenCalled();
  });

  it("refuses anyone who isn't a founder with their second step, and bad ids", async () => {
    expect((await call({ userId: "nope" })).status).toBe(400);
    m.access.mockResolvedValue({ kind: "verify", user: { id: "admin", email: null } });
    expect((await call({ userId: USER })).status).toBe(401);
    expect(m.remove).not.toHaveBeenCalled();
  });
});
