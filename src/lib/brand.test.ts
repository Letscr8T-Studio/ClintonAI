import { describe, expect, it } from "vitest";
import { brandCopy } from "@/content/app/brand";
import { contrastRatio, isReadableAccent, sniffImage, toPageBrand, websiteLabel } from "./brand";
import { brandFieldsSchema } from "./validation/brand";

const LOGO = "0b1e1c1e-1111-4111-8111-111111111111.png";

describe("contrast", () => {
  it("measures WCAG contrast", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);
  });

  it("accepts dark accents and refuses ones too light to read on white", () => {
    expect(isReadableAccent("#2E4CF6")).toBe(true);
    expect(isReadableAccent("#FFE3A3")).toBe(false);
    expect(isReadableAccent("#22C55E")).toBe(false);
    expect(isReadableAccent("blue")).toBe(false);
  });

  it("offers only readable presets", () => {
    for (const preset of brandCopy.color.presets) expect(isReadableAccent(preset.value)).toBe(true);
  });
});

describe("sniffImage", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...Array(16).fill(0)]);
  it("knows PNG, JPEG and WebP by their first bytes", () => {
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpg");
    expect(sniffImage(bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50))).toBe("webp");
  });
  it("refuses anything else, SVG included", () => {
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImage(new Uint8Array())).toBeNull();
  });
});

describe("toPageBrand", () => {
  it("turns the stored row into what the page shows", () => {
    expect(
      toPageBrand({
        name: "Acme",
        tagline: null,
        website: "https://acme.com",
        color: "#0F766E",
        logoPath: LOGO,
      }),
    ).toEqual({
      name: "Acme",
      tagline: null,
      website: "https://acme.com",
      color: "#0F766E",
      logoUrl: `/api/brand/logo/${LOGO}`,
    });
  });
  it("drops anything malformed, and is null when nothing is set", () => {
    expect(
      toPageBrand({ website: "javascript:alert(1)", color: "#FFFFFF", logoPath: "../x.svg" }),
    ).toBeNull();
    expect(toPageBrand(null)).toBeNull();
    expect(toPageBrand({ name: null, tagline: null, website: null, color: null, logoPath: null })).toBeNull();
  });
});

describe("websiteLabel", () => {
  it("shows just the host", () => expect(websiteLabel("https://www.acme.com/about")).toBe("acme.com"));
});

describe("brandFieldsSchema", () => {
  const parse = (v: Partial<Record<"name" | "tagline" | "website" | "color", string>>) =>
    brandFieldsSchema.safeParse({ name: "", tagline: "", website: "", color: "", ...v });

  it("treats empty fields as unset", () => {
    expect(parse({}).data).toEqual({ name: null, tagline: null, website: null, color: null });
  });
  it("adds https to a bare domain and upper-cases the colour", () => {
    expect(parse({ website: "acme.com/", color: "#0f766e" }).data).toMatchObject({
      website: "https://acme.com",
      color: "#0F766E",
    });
  });
  it.each([
    [{ website: "http://acme.com" }],
    [{ website: "javascript:alert(1)" }],
    [{ website: "https://user:pw@acme.com" }],
    [{ website: "localhost" }],
    [{ color: "#FFFF00" }],
    [{ color: "red" }],
    [{ name: "<b>Acme</b>" }],
    [{ tagline: "two\nlines" }],
    [{ name: "x".repeat(61) }],
  ])("refuses %o", (v) => expect(parse(v).success).toBe(false));
});
