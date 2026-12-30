// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const m = vi.hoisted(() => ({ unsubscribe: vi.fn(), verify: vi.fn() }));
vi.mock("@/server/lifecycle/repository", () => ({ unsubscribe: m.unsubscribe }));
vi.mock("@/server/lifecycle/unsubscribe", () => ({ verifyUnsubscribe: m.verify }));

const call = (q: string) => POST(new Request(`http://localhost/api/unsubscribe?${q}`, { method: "POST" }));

beforeEach(() => {
  m.unsubscribe.mockReset().mockResolvedValue(undefined);
  m.verify.mockReset().mockImplementation((u: string, t: string) => (t === "good" ? u : null));
});

describe("POST /api/unsubscribe", () => {
  it("unsubscribes the person a genuine link belongs to (one-click from the inbox)", async () => {
    const res = await call("u=u1&t=good");
    expect(await res.json()).toEqual({ ok: true });
    expect(m.unsubscribe).toHaveBeenCalledWith("u1");
  });

  it("refuses a forged link", async () => {
    expect((await call("u=u1&t=bad")).status).toBe(400);
    expect(m.unsubscribe).not.toHaveBeenCalled();
  });

  it("sends the page's form back to the page with the outcome", async () => {
    expect((await call("u=u1&t=good&page=1")).headers.get("location")).toBe(
      "http://localhost/unsubscribe?done=1",
    );
    expect((await call("u=u1&t=bad&page=1")).headers.get("location")).toBe(
      "http://localhost/unsubscribe?invalid=1",
    );
  });
});
