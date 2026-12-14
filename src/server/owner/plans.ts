import "server-only";
import type { Plan } from "@/lib/plans";
import { getSupabaseAdmin } from "@/server/supabase";

// Founders give a plan by hand (a "pass"). Service role: users have no grant on these columns.
// Callers must have passed the admin check first.

export async function setPlan(
  userId: string,
  plan: Plan,
  until: Date | null,
  note: string | null,
): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .update({ plan, plan_until: until?.toISOString() ?? null, plan_note: note })
    .eq("user_id", userId)
    .select("user_id");
  if (error) throw new Error(`Could not set plan: ${error.message}`);
  return (data ?? []).length > 0;
}
