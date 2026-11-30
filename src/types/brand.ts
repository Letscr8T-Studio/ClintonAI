/** How a sender's Safe Send reading page looks. Every field is optional: unset means our default. */
export type PageBrand = {
  /** Company or business name, shown in the page header next to the logo. */
  name: string | null;
  /** One short line under the name. */
  tagline: string | null;
  /** https:// only; shown as its host name ("acme.com"). */
  website: string | null;
  /** "#RRGGBB" for the header band: readable behind white text. */
  primaryColor: string | null;
  /** "#RRGGBB" for decorative accents (stripe, glow, rings). Never used for text, so any colour. */
  secondaryColor: string | null;
  /** Same-origin URL of the logo image, or null. */
  logoUrl: string | null;
};

/** What Settings edits (the logo is uploaded separately). */
export type BrandFields = Omit<PageBrand, "logoUrl">;
