import { appRoutes } from "@/config/routes";
import { site } from "@/config/site";
import type { Cta, NavLink } from "./types";

/**
 * In-page anchor ids. Sections render these ids and every nav link points at them,
 * so renaming one here updates both sides (and a test checks they match).
 */
export const sectionIds = {
  top: "top",
  main: "main",
  product: "product",
  how: "how",
  dashboard: "dashboard",
  outreach: "outreach",
  compare: "compare",
  roadmap: "roadmap",
  faq: "faq",
  join: "join",
} as const;

const anchor = (id: keyof typeof sectionIds) => `#${sectionIds[id]}`;

/** Google sign-in, which also signs new people up: the web app's way in. */
export const signUpHref = appRoutes.login;

/**
 * Where every main "get it" button goes: the Chrome Web Store. People add the extension first and
 * create their account the first time they use Clinton AI in Gmail (the extension opens sign-in).
 */
export const addToChromeHref = site.chromeWebStoreUrl;

export const announcement = {
  label: "Announcement",
  href: addToChromeHref,
  text: "Clinton AI is live, right inside Gmail.",
  cta: "Add to Chrome →",
};

export const mainNav: NavLink[] = [
  { href: anchor("product"), label: "Product" },
  { href: anchor("outreach"), label: "Outreach" },
  { href: anchor("roadmap"), label: "Roadmap" },
  { href: anchor("faq"), label: "FAQ" },
];

export const primaryCta: Cta = { href: addToChromeHref, label: "Add to Chrome, it's free" };

/** The header's shorter button, and the web app for people not on Chrome. */
export const headerCta: Cta = { href: addToChromeHref, label: "Add to Chrome" };
export const webAppCta: Cta = { href: signUpHref, label: "Use it on the web" };
/** For people who already have an account. */
export const signInLink: Cta = { href: signUpHref, label: "Sign in" };

/** The legal pages; real routes, so they work from any page. */
export const legalLinks: NavLink[] = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export const footerNav: NavLink[][] = [
  [
    { href: anchor("product"), label: "Product" },
    { href: anchor("dashboard"), label: "Dashboard" },
    { href: anchor("outreach"), label: "Outreach" },
  ],
  [
    { href: anchor("roadmap"), label: "Roadmap" },
    { href: anchor("faq"), label: "FAQ" },
    { href: addToChromeHref, label: "Add to Chrome" },
    signInLink,
  ],
  legalLinks,
];

export { anchor };
