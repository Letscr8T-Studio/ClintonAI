// @vitest-environment node
import { describe, expect, it } from "vitest";
import { openSealedFile } from "@/lib/safe-send-file";
import { packContent, unpackContent } from "./content";
import { filePath, sealFile, withFilePaths } from "./files";

const buffer = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

describe("sealFile", () => {
  it("seals on the server in a format the browser opens with WebCrypto", async () => {
    const data = Buffer.from("%PDF-1.7 salary letter");
    const { key, sealed } = sealFile(data);
    expect(sealed.includes(data)).toBe(false);
    const plain = await openSealedFile(buffer(sealed), key);
    expect(Buffer.from(plain).toString()).toBe("%PDF-1.7 salary letter");
  });

  it("refuses a wrong key or a tampered file", async () => {
    const { key, sealed } = sealFile(Buffer.from("hello"));
    await expect(openSealedFile(buffer(sealed), sealFile(Buffer.from("x")).key)).rejects.toThrow();
    sealed[14] = sealed[14]! ^ 1;
    await expect(openSealedFile(buffer(sealed), key)).rejects.toThrow();
  });

  it("gives every file its own key", () => {
    expect(sealFile(Buffer.from("a")).key).not.toBe(sealFile(Buffer.from("a")).key);
  });
});

describe("file paths", () => {
  it("sit next to the content file, so they can be found after the key is gone", () => {
    expect(filePath("u1/abc.bin", 0)).toBe("u1/abc.f0.bin");
    const all = withFilePaths(["u1/abc.bin"]);
    expect(all).toHaveLength(11);
    expect(all[0]).toBe("u1/abc.bin");
    expect(all.at(-1)).toBe("u1/abc.f9.bin");
  });
});

describe("content envelope", () => {
  const files = [{ name: "a.pdf", type: "application/pdf", size: 3, key: "k" }];

  it("keeps a message without files as its bare text", () => {
    expect(packContent({ body: "Hi", files: [] })).toBe("Hi");
    expect(unpackContent("Hi")).toEqual({ body: "Hi", files: [] });
  });

  it("round-trips the text and the file list", () => {
    expect(unpackContent(packContent({ body: "Hi", files }))).toEqual({ body: "Hi", files });
  });

  it("reads text that only looks like an envelope as text", () => {
    expect(unpackContent('{"v":2, nope').body).toBe('{"v":2, nope');
    expect(unpackContent('{"v":2,"body":1}').body).toBe('{"v":2,"body":1}');
  });
});
