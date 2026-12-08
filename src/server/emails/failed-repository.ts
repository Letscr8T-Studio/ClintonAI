import "server-only";
import type { EmailRow } from "@/types/database";
import { getSupabaseAdmin } from "@/server/supabase";

// Emails that couldn't be sent: they keep their encrypted body for 7 days (a daily job wipes it),
// so the user can try again, edit or discard them. Service role, always filtered by the owner.

const fail = (what: string, message: string) => new Error(`Could not ${what}: ${message}`);

/** A failed email of this user that still has its text (so it can be retried or edited). */
export async function findFailedEmail(userId: string, id: string): Promise<EmailRow | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("emails")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", "failed")
    .not("body_encrypted", "is", null)
    .maybeSingle();
  if (error) throw fail("load the email", error.message);
  return data;
}

/** Which of these failed emails still have their text (within 7 days), so Edit and Try again work. */
export async function keptIds(userId: string, ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const { data, error } = await getSupabaseAdmin()
    .from("emails")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "failed")
    .in("id", ids)
    .not("body_encrypted", "is", null);
  if (error) throw fail("check failed emails", error.message);
  return new Set(data.map((r) => r.id));
}

/** Failed → held, due now, from the account connected now, with a fresh set of attempts. */
export async function requeueFailed(userId: string, id: string, accountId: string, now = new Date()) {
  const { data, error } = await getSupabaseAdmin()
    .from("emails")
    .update({
      status: "held",
      send_at: now.toISOString(),
      account_id: accountId,
      attempt_count: 0,
      failure_reason: null,
    })
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", "failed")
    .select("id");
  if (error) throw fail("try the email again", error.message);
  return data.length > 0;
}

/** Failed → cancelled (the trigger wipes the text). False if it wasn't a failed email of theirs. */
export async function discardFailed(userId: string, id: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("emails")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", "failed")
    .select("id");
  if (error) throw fail("discard the email", error.message);
  return data.length > 0;
}
