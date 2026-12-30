// The welcome and nudge emails Clinton AI sends people after they sign up (docs/decisions.md,
// 2026-12-16). Each goes once, from Clinton AI's own address, and stops when they unsubscribe.
// Not for replies: they point people to Send feedback instead.
// Honest claims only (trust rule 7): no promise that an email can be deleted from an inbox.

export type LifecycleKind = "welcome" | "nudge_gmail" | "nudge_send";

type Email = {
  subject: string;
  /** The grey line inboxes show after the subject. */
  preview: string;
  intro: string[];
  /** A numbered "how to" list, when there is one. */
  steps?: string[];
  cta: { label: string; path: string };
  outro: string[];
};

export const lifecycleEmails: Record<LifecycleKind, Email> = {
  welcome: {
    subject: "Welcome to Clinton AI: your first email in 2 minutes",
    preview: "Add it to Chrome, connect Gmail, and send with a safety net.",
    intro: [
      "Thanks for signing up. Clinton AI checks every email for mistakes before it goes, and with Safe Send you can take an email back for up to 24 hours, even after it's opened.",
      "Here's how to send your first one:",
    ],
    steps: [
      "Add Clinton AI to Chrome. It sits next to Send in Gmail.",
      "Connect Gmail, so Clinton AI can send as you. It never reads your inbox.",
      "Write an email in Gmail and click Clinton AI next to Send. Turn on Safe Send if you might want it back.",
    ],
    cta: { label: "Connect Gmail", path: "/dashboard" },
    outro: [
      "Free includes 3 Safe Sends, 20 AI-checked emails and 10 rewrites every month.",
      "Questions or something not working? Use Send feedback in the app (tryclinton.com/feedback). The founders read every message.",
    ],
  },
  nudge_gmail: {
    subject: "One step left: connect Gmail",
    preview: "It takes about 30 seconds, and Clinton AI never reads your inbox.",
    intro: [
      "You signed up for Clinton AI, but Gmail isn't connected yet. It takes about 30 seconds.",
      "Clinton AI only asks Google for permission to send the emails you write, from your own address. It never reads your inbox.",
      "Once it's connected, Clinton AI checks each email before it goes, and Safe Send lets you take one back for up to 24 hours.",
    ],
    cta: { label: "Connect Gmail", path: "/dashboard" },
    outro: ["Stuck on something? Tell us at tryclinton.com/feedback and we'll help."],
  },
  nudge_send: {
    subject: "Ready when you are: your first email with Clinton AI",
    preview: "Gmail is connected. Here's how to send with a safety net.",
    intro: ["Gmail is connected, so you're all set. Next time you write an email that matters:"],
    steps: [
      "In Gmail, click Clinton AI next to Send (with the Chrome extension), or write it on tryclinton.com.",
      "Clinton AI checks it for mistakes: wrong names, missing attachments, a sharp tone.",
      "Turn on Safe Send if you might want to take it back. You have 24 hours, even after it's opened.",
    ],
    cta: { label: "Write an email", path: "/compose" },
    outro: ["Something in the way? Tell us at tryclinton.com/feedback."],
  },
};

export const lifecycleFooter = {
  why: "You're getting this because you signed up for Clinton AI at tryclinton.com.",
  unsubscribe: "Unsubscribe from these emails",
  greeting: (name: string | null) => (name ? `Hi ${name.split(" ")[0]},` : "Hi,"),
  signOff: "The Clinton AI team",
};

/** /unsubscribe: the page a footer link opens. */
export const unsubscribeCopy = {
  title: "Unsubscribe",
  body: "Stop welcome and tip emails from Clinton AI? Emails you send with Clinton AI aren't affected.",
  button: "Unsubscribe",
  done: "Done. You won't get these emails again.",
  invalid:
    "This link doesn't work. It may be incomplete. Sign in and tell us at tryclinton.com/feedback, and we'll take you off by hand.",
  home: "Go to tryclinton.com",
};
