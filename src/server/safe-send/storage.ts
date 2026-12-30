import "server-only";
import { getSupabaseAdmin } from "@/server/supabase";
import { withFilePaths } from "./files";

// The encrypted content and attachment files, in the private "safe-send" bucket (service role only).

const BUCKET = "safe-send";
const bucket = () => getSupabaseAdmin().storage.from(BUCKET);
/** A download link lives just long enough for the browser to fetch the encrypted file. */
const LINK_SECONDS = 60;

async function upload(path: string, data: Buffer): Promise<void> {
  const { error } = await bucket().upload(path, data, {
    contentType: "application/octet-stream",
    upsert: false,
  });
  if (error) throw new Error(`Could not store Safe Send content: ${error.message}`);
}

export async function uploadContent(path: string, sealed: string): Promise<void> {
  await upload(path, Buffer.from(sealed, "utf8"));
}

export async function uploadFile(path: string, sealed: Buffer): Promise<void> {
  await upload(path, sealed);
}

export async function downloadContent(path: string): Promise<string | null> {
  const { data, error } = await bucket().download(path);
  if (error || !data) return null;
  return data.text();
}

/** A one-minute link to one encrypted attachment (useless without its key). */
export async function fileLink(path: string): Promise<string | null> {
  const { data, error } = await bucket().createSignedUrl(path, LINK_SECONDS);
  if (error || !data) return null;
  return data.signedUrl;
}

/**
 * Deletes content files and any attachments next to them. Best effort: the key is already
 * destroyed, so a leftover file is unreadable anyway.
 */
export async function removeContent(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await bucket().remove(withFilePaths(paths));
  if (error) console.warn("Safe Send file not removed", error.message);
}
