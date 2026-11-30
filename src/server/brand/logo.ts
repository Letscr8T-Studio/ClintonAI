import "server-only";
import { randomUUID } from "node:crypto";
import { LOGO_MAX_BYTES, LOGO_TYPES, isLogoFile, logoUrl, sniffImage, type LogoExt } from "@/lib/brand";
import { getSupabaseAdmin } from "@/server/supabase";
import { getLogoPath, setLogoPath } from "./repository";

// Logo files live in the private "brand-logos" bucket under a random name. The page loads them
// through /api/brand/logo/<file>; only the server touches the bucket.

const BUCKET = "brand-logos";

export type LogoResult = { ok: true; url: string } | { ok: false; reason: "too_big" | "bad_type" };

async function removeFile(path: string | null): Promise<void> {
  if (!path) return;
  const { error } = await getSupabaseAdmin().storage.from(BUCKET).remove([path]);
  if (error) console.warn("Old logo not removed", error.message);
}

/** Checks size and real type, stores the file, points the brand at it, and drops the old one. */
export async function replaceLogo(userId: string, bytes: Uint8Array): Promise<LogoResult> {
  if (bytes.byteLength === 0 || bytes.byteLength > LOGO_MAX_BYTES) return { ok: false, reason: "too_big" };
  const ext = sniffImage(bytes);
  if (!ext) return { ok: false, reason: "bad_type" };

  const file = `${randomUUID()}.${ext}`;
  const { error } = await getSupabaseAdmin()
    .storage.from(BUCKET)
    .upload(file, bytes, { contentType: LOGO_TYPES[ext], upsert: false });
  if (error) throw new Error(`Could not store logo: ${error.message}`);

  const old = await getLogoPath(userId);
  try {
    await setLogoPath(userId, file);
  } catch (e) {
    await removeFile(file);
    throw e;
  }
  await removeFile(old);
  return { ok: true, url: logoUrl(file) };
}

export async function removeLogo(userId: string): Promise<void> {
  const old = await getLogoPath(userId);
  await setLogoPath(userId, null);
  await removeFile(old);
}

/** A logo for the page, by file name. Null if the name isn't one of ours or the file is gone. */
export async function readLogo(file: string): Promise<{ bytes: ArrayBuffer; type: string } | null> {
  if (!isLogoFile(file)) return null;
  const { data, error } = await getSupabaseAdmin().storage.from(BUCKET).download(file);
  if (error || !data) return null;
  const ext = file.split(".").pop() as LogoExt;
  return { bytes: await data.arrayBuffer(), type: LOGO_TYPES[ext] };
}
