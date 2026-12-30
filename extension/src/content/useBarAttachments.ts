import { useState } from "react";
import { attachCopy as copy } from "@/content/app/compose-options";
import { composeBarCopy } from "@/content/extension";
import { ATTACHMENT_MAX_BYTES, LIMITS } from "@/lib/validation/compose";
import type { AttachmentRef } from "@/types/emails";
import type { ExtensionApi } from "./api";

export type BarAttachment = {
  key: string;
  name: string;
  size: number;
  type: string;
  status: "uploading" | "ready" | "failed";
  path?: string;
};

/** Names go into a mail header and a storage path: no slashes or line breaks. */
const safeName = (name: string) => name.replace(/[/\\\r\n]+/g, "_").slice(0, 200) || "file";

/** The file as base64, to cross to the service worker (extension messages are JSON). */
function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Files attached with Clinton AI's Attach button in Gmail: each uploads as soon as it's picked,
 * goes with the email (Safe Send included), and is deleted if taken off before sending.
 */
export function useBarAttachments(api: Pick<ExtensionApi, "upload" | "removeUpload">) {
  const [items, setItems] = useState<BarAttachment[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const update = (key: string, patch: Partial<BarAttachment>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const add = (files: File[]) => {
    setNotice(null);
    let room = LIMITS.attachments - items.length;
    let total = items.reduce((sum, i) => sum + i.size, 0);
    for (const file of files) {
      if (room <= 0) return setNotice(copy.tooMany);
      if (file.size === 0 || total + file.size > ATTACHMENT_MAX_BYTES) {
        setNotice(copy.tooBig);
        continue;
      }
      room -= 1;
      total += file.size;
      const item: BarAttachment = {
        key: crypto.randomUUID(),
        name: safeName(file.name),
        size: file.size,
        type: file.type || "application/octet-stream",
        status: "uploading",
      };
      setItems((list) => [...list, item]);
      toBase64(file)
        .then((data) => api.upload({ name: item.name, type: item.type, size: item.size, data }))
        .then((reply) => {
          if (reply.kind === "ok") return update(item.key, { status: "ready", path: reply.ref.path });
          update(item.key, { status: "failed" });
          if (reply.kind === "signed-out") setNotice(composeBarCopy.signIn);
        })
        .catch(() => update(item.key, { status: "failed" }));
    }
  };

  const remove = (key: string) => {
    const item = items.find((i) => i.key === key);
    setItems((list) => list.filter((i) => i.key !== key));
    setNotice(null);
    if (item?.path) void api.removeUpload(item.path).catch(() => false);
  };

  const refs = (): AttachmentRef[] =>
    items.flatMap((i) =>
      i.status === "ready" && i.path ? [{ path: i.path, name: i.name, size: i.size, type: i.type }] : [],
    );

  return {
    items,
    notice,
    add,
    remove,
    refs,
    notify: setNotice,
    uploading: items.some((i) => i.status === "uploading"),
    /** For the AI check, so "see attached" isn't flagged when a file is attached here. */
    names: items.map((i) => i.name),
  };
}
