import "server-only";
import type { LifecycleKind } from "@/content/app/lifecycle-emails";
import { getSupabaseAdmin } from "@/server/supabase";

// Welcome and nudge emails: who is due one, and a record of each one sent (so it goes once).
// Service role only.

export type Due = { userId: string; email: string; name: string | null; kind: LifecycleKind };

export async function listDue(limit: number): Promise<Due[]> {
  const { data, error } = await getSupabaseAdmin().rpc("lifecycle_due", { p_limit: limit });
  if (error) throw new Error(`Could not list due emails: ${error.message}`);
  return (data ?? []).map((r) => ({
    userId: r.user_id,
    email: r.email,
    name: r.name,
    kind: r.kind as LifecycleKind,
  }));
}

/** Marks it sent before sending, so two runs can't both send it. False if already taken. */
export async function claim(userId: string, kind: LifecycleKind): Promise<boolean> {
  const { error } = await getSupabaseAdmin().from("lifecycle_emails").insert({ user_id: userId, kind });
  if (!error) return true;
  if (error.code === "23505") return false;
  throw new Error(`Could not claim the email: ${error.message}`);
}

/** The send failed: let the next run try again. */
export async function release(userId: string, kind: LifecycleKind): Promise<void> {
  await getSupabaseAdmin().from("lifecycle_emails").delete().eq("user_id", userId).eq("kind", kind);
}

export async function unsubscribe(userId: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("profiles")
    .update({ product_emails: false })
    .eq("user_id", userId);
  if (error) throw new Error(`Could not unsubscribe: ${error.message}`);
}
