/** Emails sent on one Lagos calendar day ("2026-12-01"). */
export type SentDay = { day: string; sent: number; safeSends: number };

/** App-wide totals the per-user list can't give. */
export type AppStats = {
  /** People sent a Safe Send link, and how many of them opened it. */
  safeSendPeople: number;
  safeSendOpened: number;
  checksRun: number;
  /** Checks that flagged at least one thing. */
  checksFlagging: number;
  findingsFlagged: number;
  findingsFixed: number;
  findingsDismissed: number;
};

/** One app user as the founders console sees them: counts and dates only, never email content. */
export type AppUser = {
  id: string;
  email: string;
  name: string | null;
  signedUpAt: string;
  lastSignInAt: string | null;
  onboardedAt: string | null;
  /** The connected Gmail address, and whether it still works. */
  gmail: string | null;
  gmailStatus: string | null;
  emailsSent: number;
  /** Cancelled from the Outbox: mistakes stopped by Smart Delay. */
  emailsCancelled: number;
  safeSends: number;
  withdrawn: number;
  checksRun: number;
  mistakesCaught: number;
  firstSentAt: string | null;
  lastSentAt: string | null;
  hasBrand: boolean;
  hasSignature: boolean;
  /** The plan as stored, when a given plan ends (null: no end) and why it was given. */
  plan: string;
  planUntil: string | null;
  planNote: string | null;
  gmailConnectedAt: string | null;
  emailsFailed: number;
  /** Held in the Outbox now (Smart Delay or Send later). */
  emailsWaiting: number;
  /** Sent emails that used Send later, and open tracking. */
  scheduled: number;
  tracked: number;
  /** Sent emails written in Gmail through the Chrome extension. */
  viaExtension: number;
  lastCheckAt: string | null;
  /** Last time the Chrome extension was used while signed in (hourly). */
  extensionSeenAt: string | null;
  billingPlan: string | null;
  billingStatus: string | null;
  billingPeriodEnd: string | null;
  billingCancelAtPeriodEnd: boolean;
  /** This month's counted uses, matched by the hashed sign-in email. */
  usage: { safe_send: number; check: number; rewrite: number };
};

/** One Lagos day of app activity, for Analytics. */
export type DailyRow = {
  day: string;
  signups: number;
  gmailConnected: number;
  sent: number;
  safeSends: number;
  viaExtension: number;
  cancelled: number;
  withdrawn: number;
  checks: number;
  activeUsers: number;
};

/** A week (its Lagos Monday, "2026-12-14") in which someone wrote or checked an email. */
export type ActiveWeek = { userId: string; week: string };

export type RecentKind =
  "signed_up" | "finished_tour" | "connected_gmail" | "sent" | "cancelled" | "withdrawn" | "failed";

/** One line of the activity feed: who and what, never to whom or about what. */
export type RecentEvent = {
  at: string;
  userId: string;
  email: string;
  name: string | null;
  kind: RecentKind;
  safeSend: boolean | null;
  via: string | null;
};
