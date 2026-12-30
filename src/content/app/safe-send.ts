// Safe Send: the email card recipients get, the page their link opens, and the sender's controls.
// Trust rule 7: we say "withdrawn" and "can no longer be opened", never "deleted from their inbox".

import { SAFE_SEND_MAX_RECIPIENTS } from "@/lib/validation/compose";

export { SAFE_SEND_MAX_RECIPIENTS };

/**
 * The email each recipient receives: a notification, centred on the person. Their business name
 * on top, "Ada sent you a message", a large avatar with their name and headline, the subject, one
 * button, and the full link written out small under it (a button that hides where it goes is
 * what phishing filters punish). Card only: the message itself never sits in their inbox.
 */
export const cardCopy = {
  /** The inbox preview line, before anything else in the email. */
  preheader: (sender: string, subject: string) =>
    subject ? `${sender} sent you a message: ${subject}` : `${sender} sent you a message.`,
  /** The headline: their first name. */
  headline: (first: string) => `${first} sent you a message`,
  button: "View message",
  orOpen: "Or open",
  alsoTo: (list: string) => `Also sent to ${list}.`,
  footer: "The message opens in your browser, not in this email.",
  sentWith: "Sent with Clinton AI",
  /** Plain-text version, for email apps that don't show HTML. */
  textIntro: (subject: string) =>
    subject
      ? `I've sent you a message: "${subject}". Read it here:`
      : "I've sent you a message. Read it here:",
  textFooter: "Sent with Clinton AI · tryclinton.com",
};

/** The page a link opens: /m/<token>. */
export const viewCopy = {
  title: "Private message",
  privateBadge: "Private message",
  /** The letterhead title when we don't know the sender (a link that isn't valid). */
  fallbackTitle: "Clinton AI",
  to: "To",
  from: "From",
  /** Above the subject, before the send time. */
  sent: "Sent",
  withdrawnTitle: "This message was withdrawn",
  /** Followed by the time, in the reader's own time zone. */
  withdrawnBy: (sender: string) => `${sender} withdrew it on`,
  withdrawnHelp: "If you still need it, reply to their email and ask.",
  expiredTitle: "This message has expired",
  expiredBody: "Safe Send messages can be read for 24 hours. This one can no longer be opened.",
  notFoundTitle: "This link isn't valid",
  notFoundBody: "Check that you copied the whole link from the email.",
  unreadable: "This message couldn't be opened. Ask the sender to send it again.",
  deliveredBy: "Delivered privately by",
  pitch: "Clinton AI checks your emails before they go and lets you take them back.",
  pitchLink: "Try it free",
  noSubject: "(no subject)",
  files: {
    title: "Attachments",
    download: (name: string) => `Download ${name}`,
    downloading: "Opening�",
    /** Shown on the page, under the files. */
    note: "Files open only while this message can be read.",
    unavailable: "This file can no longer be opened.",
    failed: "That didn't work. Try again in a moment.",
  },
};

/** The sender's side: Compose toggle and Outbox controls. */
export const safeSendCopy = {
  toggle: "Safe Send",
  toggleHelp:
    "Recipients get a private link instead of your text and files, so you can withdraw it for 24 hours. The subject line still shows in their inbox, and a file someone already downloaded stays with them.",
  suggest: "This one looks sensitive. Turn on Safe Send so you can take it back for 24 hours.",
  suggestButton: "Turn on Safe Send",
  tooMany: `Safe Send works for up to ${SAFE_SEND_MAX_RECIPIENTS} people.`,
  perPersonNote: "Each person gets their own private link, so Gmail keeps one sent copy per person.",
  label: "Safe Send",
  timeLeft: (time: string) => `${time} left to withdraw`,
  withdrawn: "Withdrawn",
  expired: "Expired: content deleted",
  opened: (n: number) => (n === 1 ? "Opened once" : `Opened ${n} times`),
  notOpened: "Not opened yet",
  opensNote: "Opens are approximate: some email apps open links automatically.",
  withdrawOne: "Withdraw",
  withdrawAll: "Withdraw for everyone",
  withdrawAllConfirm: "Withdraw this message for everyone? Their links will say you withdrew it.",
  withdrawYes: "Yes, withdraw",
  withdrawNo: "Keep it",
  withdrawing: "Withdrawing…",
  partialFailure: (list: string) => `Not delivered to ${list}. Their links were withdrawn.`,
};

export const safeSendErrors = {
  notFound: "This message can no longer be withdrawn.",
  failed: "Something went wrong. Please try again.",
};
