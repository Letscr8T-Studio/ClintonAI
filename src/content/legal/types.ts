// Legal pages: typed content, rendered by LegalPage. Plain words, matching what the product does.

export type LegalSection = {
  id: string;
  heading: string;
  paragraphs: string[];
  list?: string[];
  /** Paragraphs that follow the list. */
  after?: string[];
};

export type LegalDoc = {
  title: string;
  /** "3 November 2026": bump whenever the meaning changes. */
  updated: string;
  intro: string;
  sections: LegalSection[];
};

/**
 * Who is behind Clinton AI and how to reach them. CONFIRM BEFORE LAUNCH: the legal entity name and
 * its country. The founder's Gmail stands in for both mailboxes until privacy@ and support@
 * tryclinton.com exist (founder decision, 2026-12-04); switch back to those then.
 */
export const legalEntity = {
  name: "Clinton AI",
  operator: "Letscr8T Studio",
  country: "Nigeria",
  privacyEmail: "ayibakep@gmail.com",
  supportEmail: "ayibakep@gmail.com",
} as const;
