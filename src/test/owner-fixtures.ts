import type { AppUser } from "@/types/owner-users";

/** The founders console's newer AppUser fields, empty: spread into older fixtures. */
export const appUserExtras = {
  gmailConnectedAt: null,
  emailsFailed: 0,
  emailsWaiting: 0,
  scheduled: 0,
  tracked: 0,
  viaExtension: 0,
  lastCheckAt: null,
  extensionSeenAt: null,
  billingPlan: null,
  billingStatus: null,
  billingPeriodEnd: null,
  billingCancelAtPeriodEnd: false,
  usage: { safe_send: 0, check: 0, rewrite: 0 },
} satisfies Partial<AppUser>;

/** A person who signed up and did nothing else, with `over` on top. */
export function makeAppUser(over: Partial<AppUser> = {}): AppUser {
  return {
    id: "u1",
    email: "ada@obi.studio",
    name: "Ada Obi",
    signedUpAt: "2026-12-01T09:00:00Z",
    lastSignInAt: null,
    onboardedAt: null,
    gmail: null,
    gmailStatus: null,
    emailsSent: 0,
    emailsCancelled: 0,
    safeSends: 0,
    withdrawn: 0,
    checksRun: 0,
    mistakesCaught: 0,
    firstSentAt: null,
    lastSentAt: null,
    hasBrand: false,
    hasSignature: false,
    plan: "free",
    planUntil: null,
    planNote: null,
    ...appUserExtras,
    ...over,
  };
}
