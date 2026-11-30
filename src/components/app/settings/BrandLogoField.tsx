"use client";

import { useId, useRef, useState } from "react";
import { brandCopy } from "@/content/app/brand";
import { LOGO_MAX_BYTES, LOGO_TYPES } from "@/lib/brand";
import { SaveStatus, type SaveState } from "./SaveStatus";

const copy = brandCopy.logo;
const button =
  "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50";

type Props = { url: string | null; onChange: (url: string | null) => void };

/** Upload, replace or remove the page logo. Saves at once: the file goes straight to the server. */
export function BrandLogoField({ url, onChange }: Props) {
  const inputId = useId();
  const hintId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const busy = status.kind === "saving";

  const upload = async (file: File) => {
    if (file.size > LOGO_MAX_BYTES) return setStatus({ kind: "error", text: copy.tooBig });
    setStatus({ kind: "saving" });
    const form = new FormData();
    form.append("logo", file);
    try {
      const res = await fetch("/api/brand/logo", { method: "POST", body: form });
      const data = (await res.json()) as { ok: boolean; url?: string; error?: string };
      if (!data.ok || !data.url) return setStatus({ kind: "error", text: data.error ?? copy.failed });
      onChange(data.url);
      setStatus({ kind: "saved", text: copy.uploaded });
    } catch {
      setStatus({ kind: "error", text: copy.failed });
    }
  };

  const remove = async () => {
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/brand/logo", { method: "DELETE" });
      if (!res.ok) return setStatus({ kind: "error", text: copy.failed });
      onChange(null);
      setStatus({ kind: "saved", text: copy.removed });
    } catch {
      setStatus({ kind: "error", text: copy.failed });
    }
  };

  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-body">
        {copy.label}
      </label>
      <p id={hintId} className="mt-0 mb-3 text-[13px] text-muted">
        {copy.hint}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {url ? (
          <span className="inline-flex h-16 min-w-16 items-center justify-center rounded-2xl border border-line bg-white p-2">
            {/* Preview of the sender's own upload, served by our route. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="max-h-12 max-w-[160px] object-contain" />
          </span>
        ) : null}
        <input
          ref={input}
          id={inputId}
          type="file"
          accept={Object.values(LOGO_TYPES).join(",")}
          aria-describedby={hintId}
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file);
          }}
        />
        <button type="button" className={button} disabled={busy} onClick={() => input.current?.click()}>
          {busy ? copy.uploading : url ? copy.replace : copy.choose}
        </button>
        {url ? (
          <button type="button" className={button} disabled={busy} onClick={() => void remove()}>
            {copy.remove}
          </button>
        ) : null}
      </div>
      <div className="mt-2">
        <SaveStatus state={status} savingText={copy.uploading} />
      </div>
    </div>
  );
}
