// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emailActionErrors } from "@/content/app/outbox";
import { jsonRequest } from "@/test/fixtures";
import { POST as act } from "./[id]/[action]/route";
import { POST as queue } from "./route";

const m = vi.hoisted(() => ({
  user: vi.fn(),
  profile: vi.fn(),
  queue: vi.fn(),
  cancel: vi.fn(),
  sendNow: vi.fn(),
  edit: vi.fn(),
  allowance: vi.fn(),
}));
vi.mock("@/server/auth/user", () => ({ getCurrentUser: m.user }));
vi.mock("@/server/profiles/repository", () => ({ getProfile: m.profile }));
vi.mock("@/server/usage/service", () => ({ takeAllowance: m.allowance }));
vi.mock("@/server/emails/service", () => ({
  queueEmail: m.queue,
  cancelEmail: m.cancel,
  sendNow: m.sendNow,
  takeBackForEdit: m.edit,
}));

const ID = "11111111-1111-4111-8111-111111111111";
const draft = { to: ["dami@x.co"], subject: "Hi", body: "Hello" };
let seq = 0;
const action = (id: string, name: string) =>
  act(new Request(`http://localhost/api/emails/${id}/${name}`, { method: "POST" }), {
    params: Promise.resolve({ id, action: name }),
  });

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.user.mockResolvedValue({ id: `u${++seq}`, email: "ada@example.com" });
  m.profile.mockResolvedValue({ default_delay_seconds: 600 });
  m.queue.mockResolvedValue({ id: ID, sendAt: new Date("2026-10-30T10:10:00Z") });
  m.allowance.mockResolvedValue({ allowed: true, used: 1, limit: 3, plan: "free" });
});

describe("POST /api/emails Safe Send limit", () => {
  it("counts Safe Send emails, and past the limit refuses Safe Send but not normal email", async () => {
    m.allowance.mockResolvedValue({ allowed: false, used: 3, limit: 3, plan: "free" });
    const refused = await queue(jsonRequest("http://localhost/api/emails", { ...draft, safeSend: true }));
    expect(refused.status).toBe(402);
    expect(await refused.json()).toMatchObject({
      error: expect.stringMatching(/3 free Safe Sends/),
      upgrade: false,
    });
    expect(m.queue).not.toHaveBeenCalled();
    const normal = await queue(jsonRequest("http://localhost/api/emails", draft));
    expect(normal.status).toBe(200);
    expect(m.allowance).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/emails upgrade offer", () => {
  it("offers Upgrade to Pro at the limit once paid plans are on sale", async () => {
    vi.stubEnv("BACHS_SECRET_KEY", "sk_sandbox_test");
    vi.stubEnv("BACHS_PRO_PRODUCT_ID", "prod_pro");
    m.allowance.mockResolvedValue({ allowed: false, used: 3, limit: 3, plan: "free" });
    const refused = await queue(jsonRequest("http://localhost/api/emails", { ...draft, safeSend: true }));
    vi.unstubAllEnvs();
    expect(refused.status).toBe(402);
    expect((await refused.json()).upgrade).toBe(true);
  });
});

describe("POST /api/emails", () => {
  it("queues with the user's default Smart Delay", async () => {
    const res = await queue(jsonRequest("http://localhost/api/emails", draft));
    expect(await res.json()).toEqual({ ok: true, id: ID, sendAt: "2026-10-30T10:10:00.000Z" });
    expect(m.queue.mock.calls[0]![1]).toMatchObject({
      delaySeconds: 600,
      draft: { ...draft, cc: [] },
      via: "web",
    });
  });

  it("notes emails written in Gmail through the extension", async () => {
    const fromGmail = jsonRequest("http://localhost/api/emails", draft, { origin: "chrome-extension://abc" });
    await queue(fromGmail);
    expect(m.queue.mock.calls[0]![1]).toMatchObject({ via: "extension" });
  });

  it("uses a delay chosen for this email", async () => {
    await queue(jsonRequest("http://localhost/api/emails", { ...draft, delaySeconds: 60 }));
    expect(m.queue.mock.calls[0]![1].delaySeconds).toBe(60);
    expect(m.sendNow).not.toHaveBeenCalled();
  });

  it("with Smart Delay off, sends it straight away", async () => {
    m.profile.mockResolvedValue({ default_delay_seconds: 0 });
    m.sendNow.mockResolvedValue("sent");
    const res = await queue(jsonRequest("http://localhost/api/emails", draft));
    expect((await res.json()).ok).toBe(true);
    expect(m.queue.mock.calls[0]![1].delaySeconds).toBe(0);
    expect(m.sendNow).toHaveBeenCalledWith(expect.objectContaining({ id: expect.any(String) }), ID);
  });

  it("if that immediate send fails, the email stays queued for the dispatcher to retry", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.sendNow.mockRejectedValue(new Error("Gmail down"));
    const res = await queue(jsonRequest("http://localhost/api/emails", { ...draft, delaySeconds: 0 }));
    expect(await res.json()).toMatchObject({ ok: true, id: ID });
  });

  it("rejects a delay outside 1-30 minutes, and bad drafts", async () => {
    expect(
      (await queue(jsonRequest("http://localhost/api/emails", { ...draft, delaySeconds: 5 }))).status,
    ).toBe(400);
    expect((await queue(jsonRequest("http://localhost/api/emails", { ...draft, to: [] }))).status).toBe(400);
  });

  it("needs a connected Gmail and a signed-in user", async () => {
    m.queue.mockResolvedValue(null);
    const res = await queue(jsonRequest("http://localhost/api/emails", draft));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ ok: false, error: emailActionErrors.noAccount });
    m.user.mockResolvedValue(null);
    expect((await queue(jsonRequest("http://localhost/api/emails", draft))).status).toBe(401);
  });
});

describe("POST /api/emails/:id/:action", () => {
  it("cancels, sends now and takes back for editing", async () => {
    m.cancel.mockResolvedValue(true);
    m.sendNow.mockResolvedValue("sent");
    m.edit.mockResolvedValue({ ...draft, cc: [] });
    expect(await (await action(ID, "cancel")).json()).toEqual({ ok: true });
    expect(await (await action(ID, "send-now")).json()).toEqual({ ok: true, outcome: "sent" });
    expect(await (await action(ID, "edit")).json()).toEqual({ ok: true, draft: { ...draft, cc: [] } });
  });

  it("answers 404 for emails that already left, bad ids and unknown actions", async () => {
    m.cancel.mockResolvedValue(false);
    expect((await action(ID, "cancel")).status).toBe(404);
    expect((await action("not-a-uuid", "cancel")).status).toBe(404);
    expect((await action(ID, "explode")).status).toBe(404);
    expect(m.cancel).toHaveBeenCalledTimes(1);
  });
});
