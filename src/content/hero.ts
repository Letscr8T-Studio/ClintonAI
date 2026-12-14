import { anchor, primaryCta } from "./navigation";

export const hero = {
  headingId: "hero-h",
  badge: "Meet Clinton, your AI for email",
  title: "Sent the wrong email?",
  accent: "Unsend it.",
  body: "With Clinton AI you can take an email back for up to 24 hours, even after it's been opened. It also catches mistakes before you hit send and rewrites your email in one tap.",
  primaryCta,
  secondaryCta: { href: anchor("product"), label: "See everything it does" },
  reassurance: "Free to start · Sends from your own inbox · Works right inside Gmail",
};

/** The two decorative cards floating beside the hero on wide screens. */
export const heroCards = {
  unsend: {
    title: "Unsend window",
    status: "Opened",
    time: "23:41:08",
    progress: 92,
    caption: "left to take it back",
  },
  aiCheck: {
    title: "Clinton caught this",
    before: "You said",
    highlight: "attached",
    after: ", but nothing is attached.",
    fix: "Fix it",
    ignore: "Send anyway",
  },
};
