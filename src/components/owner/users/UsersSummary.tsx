import type { UsersSummary as Summary } from "@/lib/owner-users";
import { card } from "../styles";
import { Funnel } from "./Funnel";

function Kpi({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className={`${card} p-4 sm:p-5`}>
      <p className="m-0 text-xs font-medium text-muted">{label}</p>
      <p className="m-0 mt-1 font-display text-3xl font-bold tracking-tight tabular-nums">{value}</p>
      {note ? <p className="m-0 mt-2 text-xs text-subtle">{note}</p> : null}
    </div>
  );
}

/** Headline numbers, then the activation funnel: how many people reach each step. */
export function UsersSummary({ s }: { s: Summary }) {
  return (
    <>
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="People signed up" value={s.total} note={`${s.newThisWeek} in the last 7 days`} />
        <Kpi label="Active this week" value={s.activeThisWeek} note="Signed in or sent an email" />
        <Kpi label="Emails sent" value={s.totals.sent} note={`${s.totals.safeSends} with Safe Send`} />
        <Kpi
          label="Mistakes caught"
          value={s.totals.caught}
          note={`${s.totals.cancelled} emails cancelled · ${s.totals.checks} checks run`}
        />
      </section>
      <Funnel steps={s.funnel} total={s.total} className="mt-4" />
    </>
  );
}
