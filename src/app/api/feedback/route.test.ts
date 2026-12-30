// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest } from "@/test/fixtures";
import { POST } from "./route";

const m = vi.hoisted(() => ({ user: vi.fn(), save: vi.fn() }));
vi.mock("@/server/auth/user", () => ({ getCurrentUser: m.user }));
vi.mock("@/server/feedback/repository", () => ({ saveFeedback: m.save }));

let seq = 0;
const call = (body: unknown, headers: Record<string, string> = {}) =>
  POST(jsonRequest("http://localhost/api/feedback", body, headers));

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.user.mockResolvedValue({ id: `u${++seq}`, email: "ada@x.co" });
  m.save.mockResolvedValue(undefined);
});

describe("POST /api/feedback", () => {
  it("saves what the user wrote, and where from", async () => {
    const res = await call({ message: "  The Undo button didn't work  ", page: "/compose" });
    expect(await res.json()).toEqual({ ok: true });
    expect(m.save).toHaveBeenCalledWith({
      userId: `u${seq}`,
      message: "The Undo button didn't work",
      page: "/compose",
      via: "web",
    });
    await call({ message: "Pill missing", from: "extension" });
    expect(m.save).toHaveBeenLastCalledWith(expect.objectContaining({ via: "extension" }));
  });

  it("needs a signed-in user and some words", async () => {
    expect((await call({ message: "   " })).status).toBe(400);
    m.user.mockResolvedValue(null);
    expect((await call({ message: "Hi" })).status).toBe(401);
    expect(m.save).not.toHaveBeenCalled();
  });

  it("allows 5 messages every 10 minutes", async () => {
    m.user.mockResolvedValue({ id: "chatty", email: "c@x.co" });
    for (let i = 0; i < 5; i++) await call({ message: "Again" });
    expect((await call({ message: "Again" })).status).toBe(429);
  });
});
