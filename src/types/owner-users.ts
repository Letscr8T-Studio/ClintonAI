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
};
