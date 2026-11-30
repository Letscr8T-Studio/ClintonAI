import "server-only";
import { toPageBrand } from "@/lib/brand";
import type { BrandFields, PageBrand } from "@/types/brand";
import { getSupabaseForUser } from "@/server/auth/user-client";
import { getSupabaseAdmin } from "@/server/supabase";

// A user's Safe Send page brand. Reads run as the user (RLS: own row only); writes use the
// service role after the caller has validated the input and checked who is signed in.

const fail = (what: string, message: string) => new Error(`Could not ${what}: ${message}`);

/** The user's own brand, as the page would show it. Null when nothing is set. */
export async function getBrand(userId: string): Promise<PageBrand | null> {
  const supabase = await getSupabaseForUser();
  const { data, error } = await supabase
    .from("page_brands")
    .select("name, tagline, website, color, secondary_color, logo_path")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw fail("load your page brand", error.message);
  return toPageBrand(data);
}

/** For the dispatcher (no user session): the sender's brand for the Safe Send email. Service role. */
export async function getBrandForSender(userId: string): Promise<PageBrand | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("page_brands")
    .select("name, tagline, website, color, secondary_color, logo_path")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw fail("load the sender's brand", error.message);
  return toPageBrand(data);
}

export async function saveBrandFields(userId: string, fields: BrandFields): Promise<void> {
  const { primaryColor, secondaryColor, ...text } = fields;
  const { error } = await getSupabaseAdmin()
    .from("page_brands")
    .upsert(
      { user_id: userId, ...text, color: primaryColor, secondary_color: secondaryColor },
      { onConflict: "user_id" },
    );
  if (error) throw fail("save your page brand", error.message);
}

/** The current logo file, so a replaced or removed one can be deleted. */
export async function getLogoPath(userId: string): Promise<string | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("page_brands")
    .select("logo_path")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw fail("load your logo", error.message);
  return data?.logo_path ?? null;
}

export async function setLogoPath(userId: string, logoPath: string | null): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("page_brands")
    .upsert({ user_id: userId, logo_path: logoPath }, { onConflict: "user_id" });
  if (error) throw fail("save your logo", error.message);
}
