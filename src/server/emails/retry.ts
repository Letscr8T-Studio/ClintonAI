import "server-only";
import type { EmailDraft, OutboxEmail } from "@/types/emails";
import { listAccounts } from "@/server/accounts/repository";
import { decryptBody } from "./crypto";
import type { DeliveryOutcome } from "./deliver";
import * as failed from "./failed-repository";
import { recordActivity } from "./repository";
import { sendNow } from "./service";

// The Outbox's "Couldn't send" actions: try again, edit, discard. Retrying sends the same text
// from the Gmail connected now, straight away (it already waited its Smart Delay once).

type User = { id: string };

export type RetryResult = DeliveryOutcome | "no_account" | "not_found";

export async function retryFailed(user: User, id: string): Promise<RetryResult> {
  const email = await failed.findFailedEmail(user.id, id);
  // Attachments were deleted when it failed: those go through Edit, to attach them again.
  if (!email || (Array.isArray(email.attachments) && email.attachments.length > 0)) return "not_found";
  const account = (await listAccounts()).find((a) => a.status === "active");
  if (!account) return "no_account";
  if (!(await failed.requeueFailed(user.id, id, account.id))) return "not_found";
  await recordActivity([{ userId: user.id, emailId: id, action: "held" }]);
  return (await sendNow(user, id)) ?? "retry";
}

/** Edit: the text goes back to Compose once, and the failed email is closed. Files must be re-attached. */
export async function editFailed(user: User, id: string): Promise<EmailDraft | null> {
  const email = await failed.findFailedEmail(user.id, id);
  if (!email?.body_encrypted) return null;
  const body = decryptBody(email.body_encrypted);
  if (!(await failed.discardFailed(user.id, id))) return null;
  await recordActivity([{ userId: user.id, emailId: id, action: "edited" }]);
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  return {
    to: list(email.to_recipients),
    cc: list(email.cc_recipients),
    bcc: list(email.bcc_recipients),
    subject: email.subject,
    body,
    attachments: [],
  };
}

export async function discardFailed(user: User, id: string): Promise<boolean> {
  return failed.discardFailed(user.id, id);
}

/** Marks which failed emails in the list still have their text (for Edit and Try again). */
export async function attachRetryable(user: User, emails: OutboxEmail[]): Promise<OutboxEmail[]> {
  const ids = emails.filter((e) => e.status === "failed").map((e) => e.id);
  const kept = await failed.keptIds(user.id, ids);
  return emails.map((e) => (e.status === "failed" ? { ...e, textKept: kept.has(e.id) } : e));
}
