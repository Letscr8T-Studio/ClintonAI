"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { saveSignature } from "@/app/(app)/settings/actions";
import { settingsCopy } from "@/content/app/settings";
import { SIGNATURE_MAX, normalizeSignature } from "@/lib/signature";
import { SaveStatus, type SaveState } from "./SaveStatus";

const copy = settingsCopy.signature;

/** The plain-text email signature, edited in a text box and saved with a button. */
export function SignatureSetting({ initial }: { initial: string }) {
  const [saved, setSaved] = useState(initial);
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const [pending, startTransition] = useTransition();
  const id = useId();
  const unchanged = normalizeSignature(text) === normalizeSignature(saved);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setStatus({ kind: "saving" });
    startTransition(async () => {
      const result = await saveSignature(text);
      if (!result.ok) return setStatus({ kind: "error", text: result.error });
      const clean = normalizeSignature(text);
      setSaved(clean);
      setText(clean);
      setStatus({ kind: "saved", text: clean ? copy.saved : copy.cleared });
    });
  };

  return (
    <form onSubmit={submit} className="rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-7">
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-body">
        {copy.label}
      </label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        maxLength={SIGNATURE_MAX}
        placeholder={copy.placeholder}
        aria-describedby={`${id}-hint`}
        className="block w-full resize-y rounded-2xl border border-line-strong bg-surface px-4 py-3 text-[15px] leading-relaxed text-ink outline-none focus:border-brand"
      />
      <p id={`${id}-hint`} className="mt-2 mb-4 text-[13px] text-muted">
        {copy.hint}
      </p>
      <div className="flex flex-col gap-2">
        <button
          type="submit"
          disabled={pending || unchanged}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center self-start rounded-2xl bg-night px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? copy.saving : copy.save}
        </button>
        <SaveStatus state={status} savingText={copy.saving} />
      </div>
    </form>
  );
}
