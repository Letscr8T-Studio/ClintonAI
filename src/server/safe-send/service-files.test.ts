// @vitest-environment node
import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailRow } from "@/types/database";
import { unpackContent } from "./content";
import { newDataKey, openContent, sealContent } from "./keys";
import { prepareSafeSend, viewByToken } from "./service";

const repo = vi.hoisted(() => ({ createSafeSend: vi.fn(), getDataKey: vi.fn(), openByTokenHash: vi.fn() }));
const storage = vi.hoisted(() => ({
  uploadContent: vi.fn(),
  uploadFile: vi.fn(),
  downloadContent: vi.fn(),
  removeContent: vi.fn(),
}));
vi.mock("./repository", () => repo);
vi.mock("./storage", () => storage);
vi.mock("@/server/emails/repository", () => ({ recordActivity: vi.fn() }));

const email = { id: "e1", user_id: "u1", to_recipients: ["kemi@client.co"] } as unknown as EmailRow;
const pdf = { name: "offer.pdf", type: "application/pdf", data: Buffer.from("%PDF secret offer") };

beforeEach(() => {
  [...Object.values(repo), ...Object.values(storage)].forEach((fn) => fn.mockReset());
  vi.stubEnv("APP_URL", "http://localhost:3000/");
  repo.createSafeSend.mockResolvedValue({ messageId: "m1", expiresAt: "x" });
});

describe("Safe Send with attachments", () => {
  it("stores each file encrypted next to the content, and its key only inside the sealed content", async () => {
    await prepareSafeSend(email, "See attached", [pdf]);
    const contentPath = storage.uploadContent.mock.calls[0]![0] as string;
    const [filePath, sealedFile] = storage.uploadFile.mock.calls[0]! as [string, Buffer];
    expect(filePath).toBe(contentPath.replace(/\.bin$/, ".f0.bin"));
    expect(sealedFile.includes(pdf.data)).toBe(false);

    const sealed = storage.uploadContent.mock.calls[0]![1] as string;
    expect(sealed).not.toContain("offer.pdf"); // even the file name is encrypted
    const dataKey = repo.createSafeSend.mock.calls[0]![0].dataKey as string;
    const content = unpackContent(openContent(sealed, dataKey));
    expect(content.body).toBe("See attached");
    expect(content.files).toEqual([
      { name: "offer.pdf", type: "application/pdf", size: pdf.data.length, key: expect.any(String) },
    ]);
  });

  it("cleans up if a file can't be stored", async () => {
    storage.uploadFile.mockRejectedValue(new Error("storage"));
    await expect(prepareSafeSend(email, "x", [pdf])).rejects.toThrow("storage");
    expect(storage.removeContent).toHaveBeenCalledTimes(1);
    expect(repo.createSafeSend).not.toHaveBeenCalled();
  });

  it("lists the files on the page, without their keys", async () => {
    const key = newDataKey();
    const files = [{ name: "offer.pdf", type: "application/pdf", size: 9, key: "secret-key" }];
    repo.openByTokenHash.mockResolvedValue({
      recipient_email: "kemi@client.co",
      message_id: "m1",
      subject: "Offer",
      sender_name: "Ada",
      sender_email: "ada@gmail.com",
      sent_at: null,
      expires_at: new Date(Date.now() + 60_000).toISOString(),
      withdrawn_at: null,
      content_deleted_at: null,
      storage_path: "u1/x.bin",
    });
    repo.getDataKey.mockResolvedValue(key);
    storage.downloadContent.mockResolvedValue(sealContent(JSON.stringify({ v: 2, body: "Hi", files }), key));
    const view = await viewByToken(randomBytes(32).toString("base64url"));
    expect(view).toMatchObject({ kind: "readable", body: "Hi" });
    expect(view.kind === "readable" && view.files).toEqual([
      { name: "offer.pdf", type: "application/pdf", size: 9 },
    ]);
    expect(JSON.stringify(view)).not.toContain("secret-key");
  });
});
