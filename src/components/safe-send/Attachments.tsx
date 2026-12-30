"use client";

import { useState } from "react";
import { PaperclipIcon } from "@/components/ui/app-icons";
import { Download } from "@/components/ui/icons";
import { viewCopy } from "@/content/app/safe-send";
import { formatBytes } from "@/lib/files";
import { openSealedFile } from "@/lib/safe-send-file";
import type { SafeSendFile } from "@/types/safe-send";

const copy = viewCopy.files;

type Ticket =
  { ok: true; url: string; key: string; name: string; type: string } | { ok: false; error: string };

/** Fetches one encrypted attachment, decrypts it here in the browser, and saves it. */
async function saveFile(token: string, index: number): Promise<string | null> {
  const res = await fetch("/api/safe-send/file", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, index }),
  });
  const ticket = (await res.json().catch(() => null)) as Ticket | null;
  if (!ticket?.ok) return ticket?.error ?? copy.failed;
  const sealed = await fetch(ticket.url, { referrerPolicy: "no-referrer" });
  if (!sealed.ok) return copy.unavailable;
  const plain = await openSealedFile(await sealed.arrayBuffer(), ticket.key);
  const href = URL.createObjectURL(new Blob([plain], { type: ticket.type || "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = ticket.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 60_000);
  return null;
}

/**
 * The files sent with a Safe Send message. Nothing is downloaded until the reader asks, and each
 * file opens only while the message can still be read.
 */
export function Attachments({ token, files }: { token: string; files: SafeSendFile[] }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = async (index: number) => {
    setBusy(index);
    setError(null);
    try {
      setError(await saveFile(token, index));
    } catch {
      setError(copy.failed);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="safe-send-files" className="mt-10">
      <h2
        id="safe-send-files"
        className="m-0 text-[13px] font-semibold tracking-[0.08em] text-muted uppercase"
      >
        {copy.title}
      </h2>
      <ul className="mt-3 mb-0 flex list-none flex-col gap-2 p-0">
        {files.map((file, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => void open(i)}
              disabled={busy !== null}
              aria-label={copy.download(file.name)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-left text-[14px] hover:border-(--accent-2) disabled:cursor-wait"
            >
              <PaperclipIcon size={16} className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{file.name}</span>
              <span className="shrink-0 text-muted">
                {busy === i ? copy.downloading : formatBytes(file.size)}
              </span>
              <Download size={16} className="shrink-0 text-(--accent-ink)" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 mb-0 text-[13px] text-muted">{copy.note}</p>
      {error ? (
        <p role="alert" className="mt-2 mb-0 text-[13px] font-medium text-danger-ink">
          {error}
        </p>
      ) : null}
    </section>
  );
}
