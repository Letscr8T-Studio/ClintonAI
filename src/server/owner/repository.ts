import "server-only";
import type { AppUser } from "@/types/owner-users";
import { getSupabaseAdmin } from "@/server/supabase";

// Founders console data about app users (not the waitlist). Service role: callers must have
// passed requireAdmin() first. Counts and dates only, from owner_users().

export async function listAppUsers(): Promise<AppUser[]> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_users");
  if (error) throw new Error(`Could not load app users: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.user_id,
    email: r.email,
    name: r.name,
    signedUpAt: r.signed_up_at,
    lastSignInAt: r.last_sign_in_at,
    onboardedAt: r.onboarded_at,
    gmail: r.gmail,
    gmailStatus: r.gmail_status,
    emailsSent: r.emails_sent,
    emailsCancelled: r.emails_cancelled,
    safeSends: r.safe_sends,
    withdrawn: r.withdrawn,
    checksRun: r.checks_run,
    mistakesCaught: r.mistakes_caught,
    firstSentAt: r.first_sent_at,
    lastSentAt: r.last_sent_at,
    hasBrand: r.has_brand,
    hasSignature: r.has_signature,
  }));
}
