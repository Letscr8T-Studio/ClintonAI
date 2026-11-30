import type { PageBrand } from "@/types/brand";

// Pure helpers for a sender's page brand: colour contrast, the logo's address and type, and
// turning the stored row into what the page shows. Used by the server and the Settings preview.

/** Text and white-on-colour both need WCAG AA for normal text. */
export const MIN_CONTRAST = 4.5;
export const LOGO_MAX_BYTES = 1024 * 1024;
export const LOGO_TYPES = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;
export type LogoExt = keyof typeof LOGO_TYPES;

export const HEX_COLOR = /^#[0-9A-F]{6}$/;
const LOGO_FILE = /^[0-9a-f-]{36}\.(png|jpg|webp)$/;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two "#RRGGBB" colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The primary colour sits behind white text and tints links, so it must contrast with white. */
export function isReadableAccent(hex: string): boolean {
  return HEX_COLOR.test(hex) && contrastRatio(hex, "#FFFFFF") >= MIN_CONTRAST;
}

/** "https://www.acme.com/about" → "acme.com". */
export function websiteLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function isLogoFile(file: string): boolean {
  return LOGO_FILE.test(file);
}

/** Where the page loads a logo from: our own route, so the CSP stays 'self'. */
export function logoUrl(file: string): string {
  return `/api/brand/logo/${file}`;
}

/** The real type of an uploaded image from its first bytes; the browser's claim isn't trusted. */
export function sniffImage(bytes: Uint8Array): LogoExt | null {
  const starts = (sig: number[], at = 0) => sig.every((v, i) => bytes[at + i] === v);
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (starts([0xff, 0xd8, 0xff])) return "jpg";
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  return null;
}

const text = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() !== "" && v.length <= max ? v : null;

/**
 * The stored brand (the page_brands row as JSON) as the page shows it. Anything malformed is
 * dropped rather than trusted; a brand with nothing set is null.
 */
export function toPageBrand(raw: unknown): PageBrand | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const website = text(r.website, 200);
  const primary = text(r.color, 7);
  const secondary = text(r.secondary_color, 7);
  const logo = text(r.logo_path, 60);
  const brand: PageBrand = {
    name: text(r.name, 60),
    tagline: text(r.tagline, 120),
    website: website?.startsWith("https://") ? website : null,
    primaryColor: primary && isReadableAccent(primary) ? primary : null,
    secondaryColor: secondary && HEX_COLOR.test(secondary) ? secondary : null,
    logoUrl: logo && isLogoFile(logo) ? logoUrl(logo) : null,
  };
  return Object.values(brand).some((v) => v !== null) ? brand : null;
}
