// @vitest-environment node
import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailRow } from "@/types/database";

const m = vi.hoisted(() => ({
  find: vi.fn(),
  kept: vi.fn(),
  requeue: vi.fn(),
  discard: vi.fn(),
  accounts: vi.fn(),
  sendNow: vi.fn(),
  activity: vi.fn(),
}));
vi.mock("./failed-repository", () => ({
  findFailedEmail: m.find,
  keptIds: m.kept,
  requeueFailed: m.requeue,
  discardFailed: m.discard,
}));
vi.mock("@/server/accounts/repository", () => ({ listAccounts: m.accounts }));
vi.mock("./service", () => ({ sendNow: m.sendNow }));
vi.mock("./repository", () => ({ recordActivity: m.activity }));

const { encryptBody } = await import("./crypto");
const { attachRetryable, editFailed, retryFailed } = await import("./retry");

const user = { id: "u1" };
const row = (over: Partial<EmailRow> = {}) =>
  ({
    id: "e1",
    user_id: "u1",
    subject: "Invoice",
    to_recipients: ["kemi@client.co"],
    cc_recipients: [],
    bcc_recipients: [],
    attachments: [],
    body_encrypted: encryptBody("Hi Kemi"),
    status: "failed",
    ...over,
  }) as EmailRow;

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  vi.stubEnv("EMAIL_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
  m.accounts.mockResolvedValue([{ id: "acc2", status: "active" }]);
  m.requeue.mockResolvedValue(true);
  m.discard.mockResolvedValue(true);
  m.sendNow.mockResolvedValue("sent");
});

describe("retryFailed", () => {
  it("re-queues it from the Gmail connected now and sends it straight away", async () => {
    m.find.mockResolvedValue(row());
    expect(await retryFailed(user, "e1")).toBe("sent");
    expect(m.requeue).toHaveBeenCalledWith("u1", "e1", "acc2");
    expect(m.sendNow).toHaveBeenCalledWith(user, "e1");
  });

  it("needs Gmail connected", async () => {
    m.find.mockResolvedValue(row());
    m.accounts.mockResolvedValue([{ id: "acc1", status: "revoked" }]);
    expect(await retryFailed(user, "e1")).toBe("no_account");
    expect(m.requeue).not.toHaveBeenCalled();
  });

  it("won't retry an email whose files were deleted, or one that's gone", async () => {
    m.find.mockResolvedValue(row({ attachments: [{ path: "u1/x", name: "a.pdf", size: 1, type: "x" }] }));
    expect(await retryFailed(user, "e1")).toBe("not_found");
    m.find.mockResolvedValue(null);
    expect(await retryFailed(user, "e1")).toBe("not_found");
  });
});

describe("editFailed", () => {
  it("returns the text once, without files, and closes the failed email", async () => {
    m.find.mockResolvedValue(row({ attachments: [{ path: "u1/x", name: "a.pdf", size: 1, type: "x" }] }));
    expect(await editFailed(user, "e1")).toMatchObject({
      subject: "Invoice",
      body: "Hi Kemi",
      attachments: [],
    });
    expect(m.discard).toHaveBeenCalledWith("u1", "e1");
  });
});

describe("attachRetryable", () => {
  it("marks which failed emails still have their text", async () => {
    m.kept.mockResolvedValue(new Set(["a"]));
    const base = { status: "failed" } as const;
    const out = await attachRetryable(user, [
      { id: "a", ...base },
      { id: "b", ...base },
      { id: "c", status: "sent" },
    ] as never);
    expect(out.map((e) => [e.id, e.textKept])).toEqual([
      ["a", true],
      ["b", false],
      ["c", undefined],
    ]);
  });
});
