/** How a sender's Safe Send reading page looks. Every field is optional: unset means our default. */
export type PageBrand = {
  /** Company or business name, shown at the top of the page next to the logo. */
  name: string | null;
  /** One short line under the name. */
  tagline: string | null;
  /** https:// only; shown as its host name ("acme.com"). */
  website: string | null;
  /** "#RRGGBB", readable as text on white and behind white text. */
  color: string | null;
  /** Same-origin URL of the logo image, or null. */
  logoUrl: string | null;
};

/** What Settings edits (the logo is uploaded separately). */
export type BrandFields = Pick<PageBrand, "name" | "tagline" | "website" | "color">;
