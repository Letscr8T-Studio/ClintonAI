"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteUserCopy as copy } from "@/content/owner";
import { SectionTitle } from "../Headings";
import { card, consoleButton, field } from "../styles";

const danger =
  "inline-flex items-center justify-center rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

/** Deletes someone's account, once the founder has typed their email address to be sure. */
export function DeleteUser({ userId, email }: { userId: string; email: string }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/owner/delete-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? copy.errors.failed);
      router.push("/owner/users");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : copy.errors.failed);
      setBusy(false);
    }
  }

  return (
    <section aria-label={copy.title} className={`${card} p-4 sm:p-5`}>
      <SectionTitle title={copy.title} />
      <p className="m-0 text-sm text-body">{copy.body}</p>
      {open ? (
        <form
          className="mt-3 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (matches) void remove();
          }}
        >
          <label htmlFor={`${id}-confirm`} className="text-sm font-medium text-ink">
            {copy.confirmLabel(email)}
          </label>
          <input
            id={`${id}-confirm`}
            className={field}
            autoComplete="off"
            spellCheck={false}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          {error ? (
            <p role="alert" className="m-0 text-sm text-danger-ink">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={danger} disabled={!matches || busy}>
              {busy ? copy.deleting : copy.confirm}
            </button>
            <button type="button" className={consoleButton} onClick={() => setOpen(false)}>
              {copy.cancel}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="mt-3 text-sm font-semibold text-danger-ink underline-offset-2 hover:underline"
          onClick={() => setOpen(true)}
        >
          {copy.open}
        </button>
      )}
    </section>
  );
}
