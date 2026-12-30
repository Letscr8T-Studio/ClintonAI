import "server-only";
import { PAID_STATUSES } from "@/lib/plans";
import { getRefreshToken } from "@/server/accounts/repository";
import { getBilling } from "@/server/billing/repository";
import { getLogoPath } from "@/server/brand/repository";
import { revokeToken } from "@/server/google/oauth";
import { getSupabaseAdmin } from "@/server/supabase";

// A founder deletes an account from the console (test sign-ups, or someone who asked). Deleting
// the auth user cascades through every table (profile, Gmail accounts and their Vault tokens,
// emails, Safe Send messages and their keys, activity, feedback). Files live in storage, outside
// the database, so they go first. Callers must have passed the admin check.

export type DeleteOutcome = "deleted" | "not_found" | "admin" | "paying";

const FOLDER_BUCKETS = ["attachments", "safe-send"] as const;

/** Every file in a bucket under `<userId>/`. Best effort: Safe Send keys die with the rows anyway. */
async function removeFolder(bucket: string, userId: string): Promise<void> {
  const storage = getSupabaseAdmin().storage.from(bucket);
  for (let round = 0; round < 50; round++) {
    const { data, error } = await storage.list(userId, { limit: 100 });
    if (error || !data?.length) return;
    const { error: removeError } = await storage.remove(data.map((f) => `${userId}/${f.name}`));
    if (removeError) return console.warn(`Files not removed from ${bucket}`, removeError.message);
  }
}

async function isAdmin(userId: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not check admins: ${error.message}`);
  return Boolean(data);
}

async function revokeGmail(userId: string): Promise<void> {
  const { data, error } = await getSupabaseAdmin()
    .from("connected_accounts")
    .select("id")
    .eq("user_id", userId);
  if (error) throw new Error(`Could not list Gmail accounts: ${error.message}`);
  for (const { id } of data ?? []) {
    // Best effort, as when someone disconnects: the stored token is destroyed either way.
    await getRefreshToken(id)
      .then((token) => (token ? revokeToken(token) : undefined))
      .catch((e) => console.warn("Gmail token not revoked", e instanceof Error ? e.message : e));
  }
}

export async function deleteAppUser(userId: string): Promise<DeleteOutcome> {
  const admin = getSupabaseAdmin();
  const { data: found, error: findError } = await admin.auth.admin.getUserById(userId);
  if (findError || !found?.user) return "not_found";
  // Founders are removed by hand (scripts), never from the console: no deleting yourself by mistake.
  if (await isAdmin(userId)) return "admin";
  // A live subscription would keep charging someone with no account: cancel it in Bachs first.
  const billing = await getBilling(userId);
  if ((PAID_STATUSES as readonly string[]).includes(billing.status ?? "") && !billing.cancelAtPeriodEnd)
    return "paying";

  await revokeGmail(userId);
  const logo = await getLogoPath(userId).catch(() => null);
  for (const bucket of FOLDER_BUCKETS) await removeFolder(bucket, userId);
  if (logo) await admin.storage.from("brand-logos").remove([logo]);

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(`Could not delete the account: ${error.message}`);
  return "deleted";
}
