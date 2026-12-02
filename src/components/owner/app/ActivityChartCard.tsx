import type { Series } from "@/lib/owner-app";
import { longDay, shortDay } from "@/lib/time";
import type { Range } from "@/types/waitlist";
import { BarChart } from "../BarChart";
import { Delta } from "../Indicators";
import { card } from "../styles";

const LABEL_EVERY: Record<Range, number> = { 7: 1, 30: 5, 90: 15 };

type Props = { title: string; unit: string; s: Series; range: Range };

/** One activity measure per day (new users, emails sent) over the page's range. */
export function ActivityChartCard({ title, unit, s, range }: Props) {
  const data = s.daily.map((d) => ({
    key: d.day,
    label: longDay(d.day),
    short: shortDay(d.day),
    count: d.count,
  }));
  return (
    <div className={`${card} p-5`}>
      <div className="mb-5">
        <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span className="font-semibold text-ink">{s.total.toLocaleString()}</span> in the last {range} days
          <Delta cur={s.total} prev={s.prev} label="vs previous" />
        </p>
      </div>
      <BarChart data={data} unit={unit} height={180} labelEvery={LABEL_EVERY[range]} />
    </div>
  );
}
