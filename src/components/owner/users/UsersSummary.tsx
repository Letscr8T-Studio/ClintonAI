import type { UsersSummary as Summary } from "@/lib/owner-users";
import { percent } from "../format";
import { card } from "../styles";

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

      <section aria-labelledby="funnel-h" className={`${card} mt-4 p-4 sm:p-5`}>
        <h2 id="funnel-h" className="m-0 font-display text-lg font-bold tracking-tight">
          How far people get
        </h2>
        <p className="m-0 text-xs text-muted">Each step out of everyone who signed up</p>
        <ol className="m-0 mt-4 list-none space-y-3 p-0">
          {s.funnel.map((step) => {
            const pct = percent(step.count, s.total);
            return (
              <li key={step.key}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold text-ink">{step.label}</span>
                  <span className="text-muted tabular-nums">
                    {step.count} <span className="text-subtle">· {pct}%</span>
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-wash">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
