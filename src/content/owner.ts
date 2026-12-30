// Founders console: the second step (authenticator app) before the console opens.

export const mfaCopy = {
  title: "One more step",
  enrollBody:
    "The founders console holds every user's account details, so it needs a code from an authenticator app (Google Authenticator, 1Password, Authy…) as well as your sign-in.",
  verifyBody: "Enter the 6-digit code from your authenticator app.",
  start: "Set up my authenticator",
  starting: "Preparing…",
  scan: "Scan this with your authenticator app, then enter the code it shows.",
  qrAlt: "QR code to add Clinton AI's founders console to an authenticator app",
  manual: "Can't scan? Type this key instead:",
  codeLabel: "6-digit code",
  submit: "Open the console",
  checking: "Checking…",
  badCode: "Enter the 6 digits from the app.",
  wrongCode: "That code didn't match. Codes change every 30 seconds; try the current one.",
  failed: "That didn't work. Refresh the page and try again.",
  notNeeded: "You don't need this step. Refresh the page.",
  signOut: "Sign out",
};

/** Founders console → Users → Plan: give someone Pro or Business (a pass), or put them back on Free. */
export const planPassCopy = {
  column: "Plan",
  names: { free: "Free", pro: "Pro", business: "Business" },
  until: (date: string) => `until ${date}`,
  noEnd: "no end date",
  ended: "pass ended",
  change: "Change",
  changeFor: (who: string) => `Change plan for ${who}`,
  planLabel: "Plan",
  lengthLabel: "For",
  lengths: [
    { label: "30 days", days: 30 },
    { label: "90 days", days: 90 },
    { label: "1 year", days: 365 },
    { label: "No end date", days: null },
  ],
  noteLabel: "Why (optional)",
  notePlaceholder: "Team member",
  save: "Save",
  saving: "Saving…",
  cancel: "Cancel",
  failed: "Couldn't change the plan. Please try again.",
};

/** Founders console → a person's page: delete the account (test sign-ups, or on request). */
export const deleteUserCopy = {
  title: "Delete account",
  body: "Deletes their sign-in, profile, Gmail connection, emails, Safe Send messages, feedback and files. This can't be undone. Monthly usage counts stay, as the privacy policy says.",
  open: "Delete this account…",
  confirmLabel: (email: string) => `Type ${email} to confirm`,
  confirm: "Delete for good",
  deleting: "Deleting…",
  cancel: "Cancel",
  errors: {
    admin: "This is a founder's account. Remove founders by hand, not from the console.",
    paying: "They have a live Pro subscription. Cancel it in Bachs first, then delete.",
    notFound: "That account no longer exists.",
    failed: "Couldn't delete the account. Please try again.",
  },
};
