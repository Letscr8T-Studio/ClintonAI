import "server-only";
import { unpackContent } from "./content";
import { filePath } from "./files";
import { hashToken, isLinkToken, openContent } from "./keys";
import { getDataKey, peekByTokenHash } from "./repository";
import { downloadContent, fileLink } from "./storage";

export type FileTicket = { url: string; key: string; name: string; type: string };

/**
 * What the recipient's browser needs to open one attachment: a one-minute link to the encrypted
 * file and that file's own key. Null once the message is withdrawn, expired or shredded, or if
 * there is no such file: withdrawing stops every download from then on.
 */
export async function fileByToken(token: string, index: number): Promise<FileTicket | null> {
  if (!isLinkToken(token)) return null;
  const message = await peekByTokenHash(hashToken(token));
  if (!message?.readable) return null;
  const [dataKey, sealed] = await Promise.all([
    getDataKey(message.messageId),
    downloadContent(message.storagePath),
  ]);
  if (!dataKey || !sealed) return null;
  let file;
  try {
    file = unpackContent(openContent(sealed, dataKey)).files[index];
  } catch {
    return null;
  }
  if (!file) return null;
  const url = await fileLink(filePath(message.storagePath, index));
  return url ? { url, key: file.key, name: file.name, type: file.type } : null;
}
