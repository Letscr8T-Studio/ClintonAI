// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { viewCopy } from "@/content/app/safe-send";
import { jsonRequest } from "@/test/fixtures";
import { POST } from "./route";

const m = vi.hoisted(() => ({ file: vi.fn() }));
vi.mock("@/server/safe-send/download", () => ({ fileByToken: m.file }));

const call = (body: unknown) => POST(jsonRequest("http://localhost/api/safe-send/file", body));
const ticket = { url: "https://storage/signed", key: "k", name: "a.pdf", type: "application/pdf" };

beforeEach(() => {
  m.file.mockReset().mockResolvedValue(ticket);
});

describe("POST /api/safe-send/file", () => {
  it("hands over one file's link and key, never cached", async () => {
    const res = await call({ token: "t", index: 0 });
    expect(await res.json()).toEqual({ ok: true, ...ticket });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(m.file).toHaveBeenCalledWith("t", 0);
  });

  it("answers 404 once the file can't be opened, and 400 for a bad request", async () => {
    m.file.mockResolvedValue(null);
    const res = await call({ token: "t", index: 0 });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ ok: false, error: viewCopy.files.unavailable });
    expect((await call({ token: "t", index: 10 })).status).toBe(400);
    expect((await call({ index: 0 })).status).toBe(400);
  });

  it("answers 500 without details when something breaks", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.file.mockRejectedValue(new Error("db down"));
    expect(await (await call({ token: "t", index: 0 })).json()).toEqual({
      ok: false,
      error: viewCopy.files.failed,
    });
  });
});
