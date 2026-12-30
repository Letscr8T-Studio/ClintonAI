import "server-only";
import { z } from "zod";
import type { SealedFileRef } from "./files";

// What is sealed with the message key: the text, and (when there are attachments) each file's
// name, type, size and own key. Messages sealed before attachments existed are the bare text.

const envelope = z.object({
  v: z.literal(2),
  body: z.string(),
  files: z.array(
    z.object({
      name: z.string(),
      type: z.string(),
      size: z.number().int().nonnegative(),
      key: z.string(),
    }),
  ),
});

export type MessageContent = { body: string; files: SealedFileRef[] };

export function packContent(content: MessageContent): string {
  if (content.files.length === 0) return content.body;
  return JSON.stringify({ v: 2, body: content.body, files: content.files });
}

export function unpackContent(plain: string): MessageContent {
  if (plain.startsWith('{"v":2,')) {
    try {
      const parsed = envelope.safeParse(JSON.parse(plain));
      if (parsed.success) return { body: parsed.data.body, files: parsed.data.files };
    } catch {
      // Not an envelope after all: a message that happens to start that way.
    }
  }
  return { body: plain, files: [] };
}
