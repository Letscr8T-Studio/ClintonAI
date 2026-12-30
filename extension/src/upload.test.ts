// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { removeAttachment, uploadAttachment } from "./upload";

const BASE = "https://tryclinton.com";
const PATH = "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222";
const file = { name: "offer.pdf", type: "application/pdf", size: 5, data: btoa("%PDF!") };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("uploadAttachment", () => {
  it("asks tryclinton.com for an upload URL, then sends the file straight to storage", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ ok: true, path: PATH, url: "https://storage/upload?token=x" }))
      .mockResolvedValueOnce(new Response("{}"));
    expect(await uploadAttachment(BASE, file, fetchImpl)).toEqual({
      kind: "ok",
      ref: { path: PATH, name: "offer.pdf", size: 5, type: "application/pdf" },
    });
    const [askUrl, ask] = fetchImpl.mock.calls[0]!;
    expect(askUrl).toBe(`${BASE}/api/attachments`);
    expect(ask?.credentials).toBe("include");
    expect(JSON.parse(String(ask?.body))).toEqual({ name: "offer.pdf", size: 5, type: "application/pdf" });
    const [putUrl, put] = fetchImpl.mock.calls[1]!;
    expect(putUrl).toBe("https://storage/upload?token=x");
    const sent = (put?.body as FormData).get("") as Blob;
    expect(await sent.text()).toBe("%PDF!");
  });

  it("reports signed-out, refused uploads and bad files", async () => {
    const out = vi.fn<typeof fetch>().mockResolvedValue(json({ ok: false, error: "x" }, 401));
    expect(await uploadAttachment(BASE, file, out)).toEqual({ kind: "signed-out" });
    const refused = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ ok: true, path: PATH, url: "https://storage/u" }))
      .mockResolvedValueOnce(new Response("no", { status: 400 }));
    expect(await uploadAttachment(BASE, file, refused)).toEqual({ kind: "error" });
    const never = vi.fn<typeof fetch>();
    expect(await uploadAttachment(BASE, { ...file, size: 30 * 1024 * 1024 }, never)).toEqual({
      kind: "error",
    });
    expect(never).not.toHaveBeenCalled();
  });
});

describe("removeAttachment", () => {
  it("deletes a file taken off before sending", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(json({ ok: true }));
    expect(await removeAttachment(BASE, PATH, fetchImpl)).toBe(true);
    expect(fetchImpl.mock.calls[0]![1]?.method).toBe("DELETE");
  });
});
