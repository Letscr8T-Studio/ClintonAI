"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { planPassCopy as copy } from "@/content/owner";
import { paidLabel } from "@/lib/owner-revenue";
import { currentPlan, effectivePlan, PLANS, type Plan } from "@/lib/plans";
import type { AppUser } from "@/types/owner-users";
import { consoleButton } from "../styles";

const field = "rounded-lg border border-line-strong bg-white px-2 py-1.5 text-sm text-ink";
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** The plan someone is on (and until when), with a small form to give or take back a pass. */
export function PlanCell({ user, now }: { user: AppUser; now: number }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<Plan>("pro");
  const [length, setLength] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paid = paidLabel(user);
  const current = paid
    ? currentPlan(user, new Date(now))
    : effectivePlan(user.plan, user.planUntil, new Date(now));
  const lapsed = !paid && user.plan !== "free" && current === "free";
  const detail = lapsed
    ? copy.ended
    : current === "free" || paid
      ? null
      : user.planUntil
        ? copy.until(day(user.planUntil))
        : copy.noEnd;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/owner/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, plan, days: copy.lengths[length]!.days, note }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? copy.failed);
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : copy.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-[180px] flex-col gap-1.5">
      <span>
        <span className="font-semibold text-ink">{copy.names[current]}</span>
        {detail ? <span className="text-xs text-muted"> · {detail}</span> : null}
      </span>
      {paid ? <span className="text-xs font-semibold text-brand-ink">{paid}</span> : null}
      {!paid && user.planNote && current !== "free" ? (
        <span className="text-xs text-muted">{user.planNote}</span>
      ) : null}
      {open ? (
        <form
          aria-label={copy.changeFor(user.email)}
          className="flex flex-col gap-2 whitespace-normal"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <label className="flex items-center gap-2 text-xs text-muted" htmlFor={`${id}-plan`}>
            {copy.planLabel}
            <select
              id={`${id}-plan`}
              className={field}
              value={plan}
              onChange={(e) => setPlan(e.target.value as Plan)}
            >
              {PLANS.map((p) => (
                <option key={p} value={p}>
                  {copy.names[p]}
                </option>
              ))}
            </select>
          </label>
          {plan === "free" ? null : (
            <>
              <label className="flex items-center gap-2 text-xs text-muted" htmlFor={`${id}-len`}>
                {copy.lengthLabel}
                <select
                  id={`${id}-len`}
                  className={field}
                  value={length}
                  onChange={(e) => setLength(Number(e.target.value))}
                >
                  {copy.lengths.map((l, i) => (
                    <option key={l.label} value={i}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted" htmlFor={`${id}-note`}>
                {copy.noteLabel}
                <input
                  id={`${id}-note`}
                  className={field}
                  maxLength={120}
                  value={note}
                  placeholder={copy.notePlaceholder}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </>
          )}
          {error ? (
            <p role="alert" className="m-0 text-xs text-danger-ink">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <button type="submit" className={consoleButton} disabled={busy}>
              {busy ? copy.saving : copy.save}
            </button>
            <button type="button" className={consoleButton} onClick={() => setOpen(false)}>
              {copy.cancel}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="self-start text-xs font-semibold text-brand-ink underline-offset-2 hover:underline"
          aria-label={copy.changeFor(user.email)}
          onClick={() => setOpen(true)}
        >
          {copy.change}
        </button>
      )}
    </div>
  );
}
