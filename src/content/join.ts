import { sectionIds } from "./navigation";

export const joinSection = {
  id: sectionIds.join,
  headingId: "join-h",
  titleStart: "Never write",
  accent: "“please ignore my last email”",
  titleEnd: "again.",
  body: "Sign in with Google, connect your Gmail, and send your next email with Clinton. Free to start, anywhere in the world.",
  cta: "Try Clinton AI free",
};

export type StatusCardTone = "brand" | "tint" | "ink";

/** Decorative email status cards beside the form. */
export const joinStatusCards: {
  title: string;
  to: string;
  label: string;
  tone: StatusCardTone;
  tilt: string;
}[] = [
  {
    title: "Pricing deck v2",
    to: "amaka@client.co",
    label: "Withdrawn",
    tone: "brand",
    tilt: "rotate(-2deg)",
  },
  {
    title: "Re: contract terms",
    to: "legal@client.co",
    label: "Sending in 4:12",
    tone: "tint",
    tilt: "rotate(1.5deg) translateX(18px)",
  },
  {
    title: "Q3 proposal, final",
    to: "daniel@northwind.co",
    label: "Opened",
    tone: "ink",
    tilt: "rotate(-1deg)",
  },
];
