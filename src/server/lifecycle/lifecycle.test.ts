// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ listDue: vi.fn(), claim: vi.fn(), release: vi.fn(), unsubscribe: vi.fn() }));
vi.mock("./repository", () => m);

const { sendMail } = await import("./resend");
const { unsubscribeUrl, verifyUnsubscribe } = await import("./unsubscribe");
const { runLifecycle } = await import("./service");

const USER = "11111111-1111-4111-8111-111111111111";
const env = { apiKey: "re_test", from: "Clinton AI <no-reply@tryclinton.com>" };

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  vi.stubEnv("CRON_SECRET", "a-very-long-cron-secret-for-tests-only-123");
  vi.stubEnv("APP_URL", "https://tryclinton.com");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("unsubscribe links", () => {
  it("only work for the person they were made for", () => {
    const url = new URL(unsubscribeUrl(USER)!);
    expect(url.pathname).toBe("/unsubscribe");
    const t = url.searchParams.get("t");
    expect(verifyUnsubscribe(USER, t)).toBe(USER);
    expect(verifyUnsubscribe("22222222-2222-4222-8222-222222222222", t)).toBeNull();
    expect(verifyUnsubscribe(USER, "forged")).toBeNull();
    expect(verifyUnsubscribe("not-a-uuid", t)).toBeNull();
  });
});

describe("sendMail", () => {
  it("sends through Resend with one-click unsubscribe", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    await sendMail(
      env,
      { to: "ada@x.co", subject: "Hi", html: "<p>Hi</p>", text: "Hi", unsubscribeUrl: "https://u" },
      fetchImpl,
    );
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(init.body)).toMatchObject({
      from: env.from,
      to: ["ada@x.co"],
      headers: { "List-Unsubscribe": "<https://u>", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
  });

  it("fails with the status only", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 403 }));
    const error = await sendMail(
      env,
      { to: "a@x.co", subject: "", html: "", text: "", unsubscribeUrl: "" },
      fetchImpl,
    ).catch((e: Error) => e);
    expect((error as Error).message).toBe("Resend refused the email: 403");
  });
});

describe("runLifecycle", () => {
  it("does nothing until Resend is set up", async () => {
    expect(await runLifecycle()).toEqual({ sent: 0, failed: 0, skipped: "not_configured" });
    expect(m.listDue).not.toHaveBeenCalled();
  });

  it("sends each due email once, and lets a failed one be tried again", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "Clinton AI <no-reply@tryclinton.com>");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 200 }))
      .mockResolvedValueOnce(new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.listDue.mockResolvedValue([
      { userId: USER, email: "a@x.co", name: "Ada", kind: "welcome" },
      { userId: USER, email: "a@x.co", name: "Ada", kind: "nudge_gmail" },
      { userId: USER, email: "a@x.co", name: "Ada", kind: "nudge_send" },
    ]);
    m.claim.mockResolvedValueOnce(true).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    m.release.mockResolvedValue(undefined);
    expect(await runLifecycle()).toEqual({ sent: 1, failed: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(m.release).toHaveBeenCalledWith(USER, "nudge_gmail");
  });
});
