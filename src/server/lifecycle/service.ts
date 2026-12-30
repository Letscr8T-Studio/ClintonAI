import "server-only";
import { renderLifecycleEmail } from "@/lib/lifecycle-email";
import { getAppUrl } from "@/server/env";
import { getMailEnv } from "./config";
import { claim, listDue, release } from "./repository";
import { sendMail } from "./resend";
import { unsubscribeUrl } from "./unsubscribe";

/** At most this many per run (every 10 minutes): well inside Resend's rate limits. */
const BATCH = 25;

export type LifecycleRun = { sent: number; failed: number; skipped?: "not_configured" };

/** Sends every welcome and nudge email that's due, each once. Called by pg_cron. */
export async function runLifecycle(): Promise<LifecycleRun> {
  const env = getMailEnv();
  if (!env || !unsubscribeUrl("00000000-0000-4000-8000-000000000000"))
    return { sent: 0, failed: 0, skipped: "not_configured" };
  let sent = 0;
  let failed = 0;
  for (const due of await listDue(BATCH)) {
    if (!(await claim(due.userId, due.kind))) continue;
    const unsubscribe = unsubscribeUrl(due.userId)!;
    const mail = renderLifecycleEmail(due.kind, due.name, {
      appUrl: getAppUrl(),
      unsubscribeUrl: unsubscribe,
    });
    try {
      await sendMail(env, { to: due.email, ...mail, unsubscribeUrl: unsubscribe });
      sent += 1;
    } catch (error) {
      failed += 1;
      await release(due.userId, due.kind).catch(() => {});
      console.error("Lifecycle email failed", due.kind, error instanceof Error ? error.message : error);
    }
  }
  return { sent, failed };
}
