import { z } from "zod";
import { isReadableAccent } from "@/lib/brand";

// What a user can set for their Safe Send page. Empty fields mean "use the default" (null).
// Mirrors the checks in the page_brands migration.

const plainLine = (max: number, tooLong: string) =>
  z
    .string()
    .trim()
    .max(max, tooLong)
    .refine((v) => !/[\r\n<>]/.test(v), "Use letters, spaces and simple punctuation only.")
    .transform((v) => (v === "" ? null : v));

/** "acme.com" → "https://acme.com". Only https, and no user:password@ tricks. */
const website = z
  .string()
  .trim()
  .max(200, "Keep the web address under 200 characters.")
  .transform((v, ctx) => {
    if (v === "") return null;
    const withScheme = /^[a-z]+:\/\//i.test(v) ? v : `https://${v}`;
    try {
      const url = new URL(withScheme);
      if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes("."))
        throw new Error("bad");
      return url.href.replace(/\/$/, "");
    } catch {
      ctx.addIssue({ code: "custom", message: "Enter a web address like acme.com." });
      return z.NEVER;
    }
  });

const color = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .refine((v) => v === "" || isReadableAccent(v), "Pick a darker colour so text stays easy to read.")
  .transform((v) => (v === "" ? null : v));

export const brandFieldsSchema = z.object({
  name: plainLine(60, "Keep the name under 60 characters."),
  tagline: plainLine(120, "Keep the tagline under 120 characters."),
  website,
  color,
});

export type BrandFieldsInput = z.input<typeof brandFieldsSchema>;
