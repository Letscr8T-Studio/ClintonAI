// Plans and monthly limits: what users see when they reach one, and the "Your plan" section.

import type { Plan, UsageKind } from "@/lib/plans";

export const usageCopy = {
  /** Shown with any limit message once paid plans are on sale. */
  upgrade: "Upgrade to Pro",
  upgradeHref: "/settings#plan",
  /** Safe Send refused: the email itself can still go, as a normal email (advise, never block). */
  safeSendLimit: (limit: number, reset: string) =>
    `You've used your ${limit} free Safe Sends this month. They come back on ${reset}. Turn Safe Send off to send this as a normal email.`,
  rewriteLimit: (limit: number, reset: string) =>
    `You've used your ${limit} free rewrites this month. They come back on ${reset}.`,
  /** The check still runs, with the built-in rules only. */
  checkLimit: (limit: number, reset: string) =>
    `You've used this month's ${limit} free AI checks, so Clinton checked this email with its built-in rules only. Full checks come back on ${reset}.`,
};

export const planCopy = {
  id: "plan",
  title: "Your plan",
  body: "What you've used this month. Counts start again on the 1st.",
  names: { free: "Free", pro: "Pro", business: "Business" } satisfies Record<Plan, string>,
  kinds: {
    safe_send: "Safe Send emails",
    check: "Emails checked by AI",
    rewrite: "Rewrites",
  } satisfies Record<UsageKind, string>,
  of: (used: number, limit: number) => `${used} of ${limit}`,
  unlimited: (used: number) => `${used} · unlimited`,
  resets: (date: string) => `Resets on ${date}`,
  passUntil: (date: string) => `Until ${date}.`,
  /** Until paid plans open. */
  upgradeSoon: "Pro, with unlimited Safe Send, checks and rewrites, is coming very soon.",
};
