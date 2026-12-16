import { DAY_MS } from "@/lib/time";
import type { AppUser } from "@/types/owner-users";

// How far each person got, in words a founder can act on, and who needs a nudge. Pure.

export const STAGES = [
  { key: "signed_up", label: "Signed up", hint: "Hasn't finished the welcome tour or connected Gmail" },
  { key: "toured", label: "Tour done · no Gmail", hint: "Finished the tour but never connected Gmail" },
  {
    key: "reconnect",
    label: "Gmail disconnected",
    hint: "Google access was removed; they need to reconnect",
  },
  {
    key: "connected",
    label: "Gmail connected · not sent",
    hint: "Ready to go, but hasn't sent an email yet",
  },
  { key: "trying", label: "Sent 1–4", hint: "Trying it out" },
  { key: "regular", label: "Sent 5+", hint: "Using it regularly" },
] as const;

export type StageKey = (typeof STAGES)[number]["key"];
export type Stage = (typeof STAGES)[number];

/** Gone quiet: sent before, but nothing for this long. */
export const QUIET_DAYS = 14;

const gmailWorks = (u: AppUser) => u.gmail !== null && u.gmailStatus === "active";

export function stageKey(u: AppUser): StageKey {
  if (u.emailsSent >= 5) return "regular";
  if (u.emailsSent > 0) return "trying";
  if (gmailWorks(u)) return "connected";
  if (u.gmail) return "reconnect";
  if (u.onboardedAt) return "toured";
  return "signed_up";
}

export const stageOf = (u: AppUser): Stage => STAGES.find((s) => s.key === stageKey(u))!;

/** The later of the last sign-in, email sent, AI check and extension use. */
export function lastActive(u: AppUser): string | null {
  const times = [u.lastSignInAt, u.lastSentAt, u.lastCheckAt, u.extensionSeenAt].filter(
    (t): t is string => t !== null,
  );
  return times.length ? times.reduce((a, b) => (Date.parse(a) > Date.parse(b) ? a : b)) : null;
}

export function isQuiet(u: AppUser, now: number): boolean {
  const last = lastActive(u);
  return u.emailsSent > 0 && last !== null && now - Date.parse(last) > QUIET_DAYS * DAY_MS;
}

/** Where they use it: the extension in Gmail, the web app, both, or nowhere yet. */
export function whereOf(u: AppUser): "Gmail extension" | "Web" | "Both" | "—" {
  const web = u.emailsSent - u.viaExtension > 0;
  const ext = u.viaExtension > 0 || u.extensionSeenAt !== null;
  if (web && ext) return "Both";
  if (ext) return "Gmail extension";
  return web ? "Web" : "—";
}

export type Nudge = { user: AppUser; reason: string };

/**
 * People worth an email from a founder, most urgent first: payments failing, Gmail broken,
 * emails that failed, then people stuck a day or more at a step.
 */
export function nudges(users: AppUser[], now: number): Nudge[] {
  const dayOld = (iso: string | null) => iso !== null && now - Date.parse(iso) > DAY_MS;
  const out: Nudge[] = [];
  for (const u of users) {
    const stage = stageKey(u);
    if (u.billingStatus === "past_due") out.push({ user: u, reason: "Payment failing" });
    else if (stage === "reconnect") out.push({ user: u, reason: "Gmail disconnected" });
    else if (u.emailsFailed > 0) out.push({ user: u, reason: `${u.emailsFailed} email(s) failed to send` });
    else if (stage === "connected" && dayOld(u.gmailConnectedAt ?? u.signedUpAt))
      out.push({ user: u, reason: "Connected Gmail, hasn't sent" });
    else if ((stage === "toured" || stage === "signed_up") && dayOld(u.signedUpAt))
      out.push({ user: u, reason: "Never connected Gmail" });
    else if (isQuiet(u, now)) out.push({ user: u, reason: `Quiet for ${QUIET_DAYS}+ days` });
  }
  const rank = ["Payment failing", "Gmail disconnected"];
  const order = (n: Nudge) =>
    rank.includes(n.reason) ? rank.indexOf(n.reason) : n.reason.includes("failed") ? 2 : 3;
  return out.sort(
    (a, b) => order(a) - order(b) || Date.parse(b.user.signedUpAt) - Date.parse(a.user.signedUpAt),
  );
}
