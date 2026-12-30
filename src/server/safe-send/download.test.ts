// @vitest-environment node
import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fileByToken } from "./download";
import { hashToken, newDataKey, sealContent } from "./keys";

const m = vi.hoisted(() => ({ peek: vi.fn(), key: vi.fn(), download: vi.fn(), link: vi.fn() }));
vi.mock("./repository", () => ({ peekByTokenHash: m.peek, getDataKey: m.key }));
vi.mock("./storage", () => ({ downloadContent: m.download, fileLink: m.link }));

const token = randomBytes(32).toString("base64url");
const dataKey = newDataKey();
const files = [{ name: "offer.pdf", type: "application/pdf", size: 9, key: "file-key" }];

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.peek.mockResolvedValue({ messageId: "m1", storagePath: "u1/x.bin", readable: true });
  m.key.mockResolvedValue(dataKey);
  m.download.mockResolvedValue(sealContent(JSON.stringify({ v: 2, body: "Hi", files }), dataKey));
  m.link.mockResolvedValue("https://storage/signed");
});

describe("fileByToken", () => {
  it("gives a short link to the encrypted file and that file's key, without counting an open", async () => {
    expect(await fileByToken(token, 0)).toEqual({
      url: "https://storage/signed",
      key: "file-key",
      name: "offer.pdf",
      type: "application/pdf",
    });
    expect(m.peek).toHaveBeenCalledWith(hashToken(token));
    expect(m.link).toHaveBeenCalledWith("u1/x.f0.bin");
  });

  it("stops once the message is withdrawn or expired", async () => {
    m.peek.mockResolvedValue({ messageId: "m1", storagePath: "u1/x.bin", readable: false });
    expect(await fileByToken(token, 0)).toBeNull();
    expect(m.key).not.toHaveBeenCalled();
  });

  it("refuses bad tokens, unknown links, shredded keys and files that don't exist", async () => {
    expect(await fileByToken("nope", 0)).toBeNull();
    expect(await fileByToken(token, 1)).toBeNull();
    m.key.mockResolvedValue(null);
    expect(await fileByToken(token, 0)).toBeNull();
    m.peek.mockResolvedValue(null);
    expect(await fileByToken(token, 0)).toBeNull();
    expect(m.link).not.toHaveBeenCalled();
  });
});
