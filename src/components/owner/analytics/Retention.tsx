import type { Cohort } from "@/lib/owner-retention";
import { shortDay } from "@/lib/time";
import { SectionTitle } from "../Headings";
import { card } from "../styles";

const shade = (v: number) =>
  v === 0
    ? "bg-paper text-subtle"
    : v < 25
      ? "bg-brand-wash text-ink"
      : v < 50
        ? "bg-brand-tint text-ink"
        : v < 75
          ? "bg-brand-mist text-ink"
          : "bg-brand text-white";

/** Of each week's sign-ups, the share who wrote or checked an email that week and each week after. */
export function Retention({ cohorts }: { cohorts: Cohort[] }) {
  const width = Math.max(...cohorts.map((c) => c.weeks.length), 1);
  return (
    <section aria-label="Do people come back" className={`${card} p-4 sm:p-5`}>
      <SectionTitle
        title="Do people come back?"
        sub="Each row: people who signed up that week. Week 0 is their first week. A cell: share who wrote or checked an email."
      />
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Retention table, scrolls sideways"
      >
        <table className="w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th scope="col" className="px-2 text-left font-semibold whitespace-nowrap text-muted">
                Signed up
              </th>
              <th scope="col" className="px-2 text-right font-semibold text-muted">
                People
              </th>
              {Array.from({ length: width }, (_, k) => (
                <th key={k} scope="col" className="px-1 text-center font-semibold text-muted">
                  W{k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cohorts.map((c) => (
              <tr key={c.week}>
                <th scope="row" className="px-2 text-left font-medium whitespace-nowrap text-body">
                  Week of {shortDay(c.week)}
                </th>
                <td className="px-2 text-right text-body tabular-nums">{c.size}</td>
                {Array.from({ length: width }, (_, k) => {
                  const v = c.weeks[k];
                  if (v === undefined || c.size === 0) return <td key={k} />;
                  return (
                    <td
                      key={k}
                      className={`min-w-10 rounded-md px-1 py-1.5 text-center font-semibold tabular-nums ${shade(v)}`}
                    >
                      {v}%
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
