"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { feedbackCopy as copy } from "@/content/app/feedback";

type Props = { from: "web" | "extension"; page: string | null };

/** A box and a button: the user's words go to the founders (POST /api/feedback). */
export function FeedbackForm({ from, page }: Props) {
  const id = useId();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!message.trim()) return setError(copy.errors.empty);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, from, ...(page ? { page } : {}) }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? copy.errors.failed);
      setSent(true);
      setMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : copy.errors.failed);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-[28px] border border-line bg-surface p-5 sm:p-6">
        <p role="status" className="m-0 text-base font-medium text-ink">
          {copy.thanks}
        </p>
        <Button variant="secondary" size="sm" onClick={() => setSent(false)}>
          {copy.another}
        </Button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-[28px] border border-line bg-surface p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {copy.label}
      </label>
      <textarea
        id={id}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={2000}
        rows={7}
        placeholder={copy.placeholder}
        aria-describedby={`${id}-note`}
        className="w-full resize-y rounded-2xl border border-line-strong bg-paper px-4 py-3 text-base text-ink outline-none placeholder:text-placeholder focus:border-brand focus:bg-surface"
      />
      <p id={`${id}-note`} className="m-0 text-[13px] text-muted">
        {copy.privacy}
      </p>
      {error ? (
        <p role="alert" className="m-0 text-[13px] font-medium text-danger-ink">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={busy} className="self-start">
        {busy ? copy.sending : copy.send}
      </Button>
    </form>
  );
}
