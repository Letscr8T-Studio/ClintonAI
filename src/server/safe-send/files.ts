import "server-only";
import { createCipheriv, randomBytes } from "node:crypto";
import type { SafeSendFile } from "@/types/safe-send";
import { SAFE_SEND_FILE_IV_BYTES } from "@/lib/safe-send-file";

// Safe Send attachments. Each file gets its own random AES-256-GCM key; the key, name and type
// live only inside the message's sealed content (so destroying the message key shreds them
// too). Stored as iv ‖ ciphertext ‖ tag, which is what WebCrypto decrypts in the recipient's
// browser: the plain file never passes through our server on the way out.

const MAX_FILES = 10;

/** One attached file inside the sealed content: what the page shows, plus how to open it. */
export type SealedFileRef = SafeSendFile & { key: string };

export function sealFile(data: Buffer): { key: string; sealed: Buffer } {
  const key = randomBytes(32);
  const iv = randomBytes(SAFE_SEND_FILE_IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(data), cipher.final()]);
  return { key: key.toString("base64"), sealed: Buffer.concat([iv, body, cipher.getAuthTag()]) };
}

/**
 * Where file number `index` of a message lives: next to its content file, so the paths can be
 * worked out after the key (and with it the file list) is destroyed.
 */
export function filePath(storagePath: string, index: number): string {
  return `${storagePath.replace(/\.bin$/, "")}.f${index}.bin`;
}

/** The content file and every place one of its attachments could be, for deleting. */
export function withFilePaths(storagePaths: string[]): string[] {
  return storagePaths.flatMap((p) => [p, ...Array.from({ length: MAX_FILES }, (_, i) => filePath(p, i))]);
}
