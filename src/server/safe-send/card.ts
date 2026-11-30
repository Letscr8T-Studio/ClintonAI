import "server-only";
import { cardCopy as copy } from "@/content/app/safe-send";
import { HEX_COLOR, isReadableAccent } from "@/lib/brand";
import { initialsOf } from "@/lib/initials";
import { signOffLines } from "@/lib/signature";
import type { PageBrand } from "@/types/brand";
import { cardHtml } from "./card-html";

// The email a Safe Send recipient receives: a link, never the message itself, so withdrawing
// really works. Laid out like a notification about a person: who, their headline, one button,
// and the full link written out (link text that hides its address is a phishing signal).

export type CardInput = {
  senderName: string;
  subject: string;
  link: string;
  /** The other people it went to, shown so the recipient knows who else has it. */
  others: string[];
  /** The sender's page brand: its colours and business name go on the card (never the logo). */
  brand?: Pick<PageBrand, "name" | "primaryColor" | "secondaryColor"> | null;
  /** The sender's signature: its first line after their name is their headline ("Founder, Acme"). */
  signature?: string | null;
};

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Every user-provided string goes through this before it touches HTML. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c]!);
}

const HEADLINE_MAX = 90;

/** The line under the sender's name: from their signature, else their business. */
export function senderHeadline(
  senderName: string,
  signature?: string | null,
  business?: string | null,
): string | null {
  const line = signature ? signOffLines(signature, senderName)[0]?.trim() : undefined;
  const pick = line || business || null;
  return pick && pick.length > HEADLINE_MAX ? `${pick.slice(0, HEADLINE_MAX - 1).trimEnd()}…` : pick;
}

export function buildCard(input: CardInput): { html: string; text: string } {
  const { senderName, subject, link, others, brand } = input;
  const alsoTo = others.length ? copy.alsoTo(others.join(", ")) : null;
  const headline = senderHeadline(senderName, input.signature, brand?.name);
  const first = senderName.split(/\s+/)[0] || senderName;

  const html = cardHtml({
    sender: escapeHtml(senderName),
    first: escapeHtml(first),
    initials: escapeHtml(initialsOf(senderName)),
    headline: headline ? escapeHtml(headline) : null,
    preheader: escapeHtml(copy.preheader(senderName, subject)),
    subject: subject ? escapeHtml(subject) : null,
    href: escapeHtml(link),
    others: alsoTo ? escapeHtml(alsoTo) : null,
    business: brand?.name ? escapeHtml(brand.name) : null,
    // Colours go into style attributes, so only exact, checked #RRGGBB values get through.
    primary: brand?.primaryColor && isReadableAccent(brand.primaryColor) ? brand.primaryColor : null,
    secondary: brand?.secondaryColor && HEX_COLOR.test(brand.secondaryColor) ? brand.secondaryColor : null,
  });

  const text = [
    copy.textIntro(subject),
    link,
    ...(alsoTo ? [alsoTo] : []),
    [senderName, headline].filter(Boolean).join("\n"),
    copy.textFooter,
  ].join("\n\n");

  return { html, text };
}
