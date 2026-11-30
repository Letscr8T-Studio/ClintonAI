import { describe, expect, it } from "vitest";
import { appendSignature, normalizeSignature, signOffLines, splitSignature } from "./signature";
import { signatureSchema } from "./validation/profile";

const SIG = "Ada Obi\nFounder, Obi Studio";

describe("signature", () => {
  it("tidies line ends, trailing spaces and blank edges", () => {
    expect(normalizeSignature("\r\n  Ada Obi  \r\nFounder \n\n")).toBe("Ada Obi\nFounder");
    expect(normalizeSignature(null)).toBe("");
  });

  it("goes under the message after one blank line, once", () => {
    expect(appendSignature("Hi Kemi\n\n", SIG)).toBe(`Hi Kemi\n\n${SIG}`);
    expect(appendSignature(`Hi Kemi\n\n${SIG}`, SIG)).toBe(`Hi Kemi\n\n${SIG}`);
    expect(appendSignature("Hi Kemi", "  ")).toBe("Hi Kemi");
  });

  it("comes off again only when the message ends with it", () => {
    expect(splitSignature(`Hi Kemi\n\n${SIG}\n`, SIG)).toEqual({ body: "Hi Kemi", signature: SIG });
    expect(splitSignature("Hi Kemi", SIG)).toEqual({ body: "Hi Kemi", signature: null });
    expect(splitSignature(`Hi\n\n${SIG}`, "Old signature")).toEqual({
      body: `Hi\n\n${SIG}`,
      signature: null,
    });
    expect(splitSignature("Hi", null)).toEqual({ body: "Hi", signature: null });
  });

  it("drops a first line that repeats the sender's name in the sign-off", () => {
    expect(signOffLines(SIG, "ada obi")).toEqual(["Founder, Obi Studio"]);
    expect(signOffLines("Founder\nObi Studio", "Ada Obi")).toEqual(["Founder", "Obi Studio"]);
  });

  it("validates: up to 12 lines and 1000 characters, empty means none", () => {
    expect(signatureSchema.parse("  ")).toBeNull();
    expect(signatureSchema.parse(` ${SIG} \n`)).toBe(SIG);
    expect(signatureSchema.safeParse(Array(13).fill("x").join("\n")).success).toBe(false);
    expect(signatureSchema.safeParse("x".repeat(1001)).success).toBe(false);
  });
});
