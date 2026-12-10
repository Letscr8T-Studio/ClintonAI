// Shared shapes for marketing content. Components render these; they never hard-code copy.

/** Whether a feature is live today ("live") or still to come ("soon"). */
export type Availability = "live" | "soon";

/** A product area can be part-way there: some of its features live, the rest to come. */
export type PillarStatus = Availability | "partly";

export type NavLink = { href: string; label: string };

export type Cta = { href: string; label: string };

export type SectionCopy = {
  id: string;
  headingId: string;
  pill: string;
  title: string;
  accent?: string;
  description?: string;
};

export type FaqItem = { question: string; answer: string };
