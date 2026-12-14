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
};
