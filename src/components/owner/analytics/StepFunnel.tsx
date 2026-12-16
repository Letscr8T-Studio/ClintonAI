import { formatHours, type Analytics } from "@/lib/owner-analytics";
import { SectionTitle } from "../Headings";
import { card } from "../styles";

/** Each step out of everyone, and how many of the step before made it: where people drop off. */
export function StepFunnel({ a }: { a: Analytics }) {
  return (
    <section aria-label="Where people drop off" className={`${card} p-4 sm:p-5`}>
      <SectionTitle
        title="Where people drop off"
        sub="Bars: share of everyone who signed up. Arrows: share of the step before."
      />
      <ol className="m-0 list-none space-y-3 p-0">
        {a.steps.map((s, i) => (
          <li key={s.key}>
            {i > 0 ? (
              <p
                className={`m-0 mb-1 text-[11px] font-semibold ${s.ofPrev < 50 ? "text-danger-ink" : "text-subtle"}`}
              >
                <span aria-hidden="true">↓ </span>
                {s.ofPrev}% of the step before
              </p>
            ) : null}
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold text-ink">{s.label}</span>
              <span className="text-muted tabular-nums">
                {s.count} <span className="text-subtle">· {s.ofAll}%</span>
              </span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-wash">
              <div className="h-full rounded-full bg-brand" style={{ width: `${s.ofAll}%` }} />
            </div>
          </li>
        ))}
      </ol>
      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-xs text-muted">Sign-up to Gmail connected</dt>
          <dd className="m-0 font-display text-xl font-bold">{formatHours(a.medianHours.gmail)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Sign-up to first email</dt>
          <dd className="m-0 font-display text-xl font-bold">{formatHours(a.medianHours.firstSend)}</dd>
        </div>
      </dl>
      <p className="m-0 mt-1 text-[11px] text-subtle">Typical (median) time, for people who got there.</p>
    </section>
  );
}
