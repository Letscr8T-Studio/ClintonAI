import "server-only";
import type { Profile } from "@/types/database";
import { getSupabaseForUser } from "@/server/auth/user-client";
import { getSupabaseAdmin } from "@/server/supabase";

// Runs as the signed-in user: RLS limits reads and writes to their own profile, and column
// grants limit updates to the settings columns.

export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await getSupabaseForUser();
  const { data, error } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  return data;
}

export async function completeOnboarding(userId: string, delaySeconds: number): Promise<void> {
  const supabase = await getSupabaseForUser();
  const { error } = await supabase
    .from("profiles")
    .update({ default_delay_seconds: delaySeconds, onboarded_at: new Date().toISOString() })
    .eq("user_id", userId);
  if (error) throw new Error(`Could not save onboarding: ${error.message}`);
}

/** Settings the user can change. Column grants allow exactly these (plus onboarding). */
export async function updateSettings(
  userId: string,
  patch: {
    default_delay_seconds?: number;
    display_name?: string;
    open_tracking?: boolean;
    signature?: string | null;
  },
): Promise<void> {
  const supabase = await getSupabaseForUser();
  const { error } = await supabase.from("profiles").update(patch).eq("user_id", userId);
  if (error) throw new Error(`Could not save settings: ${error.message}`);
}

/** For the dispatcher (no user session): the signature, for the Safe Send card's headline. */
export async function getSenderSignature(userId: string): Promise<string | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("signature")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  return data?.signature ?? null;
}

/** For the dispatcher (no user session): the name shown in the From line. Service role. */
export async function getSenderName(userId: string): Promise<string | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("display_name")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  return data?.display_name ?? null;
}

/**
 * The Chrome extension was used (GET /api/me). Written at most hourly, by the server: the founders
 * console shows who uses Clinton AI inside Gmail. Never fails the caller.
 */
export async function markExtensionSeen(userId: string, now = new Date()): Promise<void> {
  const hourAgo = new Date(now.getTime() - 3_600_000).toISOString();
  const { error } = await getSupabaseAdmin()
    .from("profiles")
    .update({ extension_seen_at: now.toISOString() })
    .eq("user_id", userId)
    .or(`extension_seen_at.is.null,extension_seen_at.lt.${hourAgo}`);
  if (error) console.error("Could not record extension use", error.message);
}
