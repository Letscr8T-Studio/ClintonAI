import { uploadRequestSchema } from "@/lib/validation/compose";
import type { AttachmentRef } from "@/types/emails";

// Files attached with Clinton AI's own Attach button in Gmail. Gmail's own attachments stay on
// Google's servers where we can't reach them, so the person picks files through us instead. Like
// Compose on the web: tryclinton.com gives a one-time upload URL into the person's own folder,
// and the file goes straight to storage (never through our server, so no size limit there).

/** One picked file, as it crosses from the Gmail page to the service worker (base64: messages are JSON). */
export type UploadFile = { name: string; type: string; size: number; data: string };

export type UploadReply = { kind: "ok"; ref: AttachmentRef } | { kind: "signed-out" } | { kind: "error" };

const json = (body: unknown): RequestInit => ({
  credentials: "include",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

export async function uploadAttachment(
  base: string,
  file: UploadFile,
  fetchImpl: typeof fetch = fetch,
): Promise<UploadReply> {
  const meta = uploadRequestSchema.safeParse({ name: file.name, size: file.size, type: file.type });
  if (!meta.success) return { kind: "error" };
  try {
    const res = await fetchImpl(`${base}/api/attachments`, { method: "POST", ...json(meta.data) });
    if (res.status === 401) return { kind: "signed-out" };
    const answer = (await res.json()) as { ok: boolean; path?: string; url?: string };
    if (!answer.ok || !answer.path || !answer.url) return { kind: "error" };
    const form = new FormData();
    form.append("cacheControl", "3600");
    form.append("", new Blob([bytes(file.data)], { type: meta.data.type }), meta.data.name);
    const put = await fetchImpl(answer.url, { method: "PUT", body: form, headers: { "x-upsert": "false" } });
    if (!put.ok) return { kind: "error" };
    return { kind: "ok", ref: { path: answer.path, ...meta.data } };
  } catch {
    return { kind: "error" };
  }
}

/** A file taken off before sending. Best effort: anything left is swept within a day. */
export async function removeAttachment(
  base: string,
  path: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const res = await fetchImpl(`${base}/api/attachments`, { method: "DELETE", ...json({ path }) });
    return res.ok;
  } catch {
    return false;
  }
}
