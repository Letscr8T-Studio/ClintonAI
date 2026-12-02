import { longDay, shortDay } from "@/lib/time";
import type { Analytics, Range } from "@/types/waitlist";
import { BarChart } from "../BarChart";
import { Delta } from "../Indicators";
import { RangeNav } from "../RangeNav";
import { card } from "../styles";

const LABEL_EVERY: Record<Range, number> = { 7: 1, 30: 5, 90: 15 };

/** Signups per day with a 7 / 30 / 90 day switcher. */
export function SignupsChartCard({ a, range }: { a: Analytics; range: Range }) {
  const data = a.daily.map((d) => ({
    key: d.day,
    label: longDay(d.day),
    short: shortDay(d.day),
    count: d.count,
  }));

  return (
    <div className={`${card} p-5 lg:col-span-2`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight">Signups</h2>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span className="font-semibold text-ink">{a.rangeTotal.toLocaleString()}</span> in the last{" "}
            {range} days
            <Delta cur={a.rangeTotal} prev={a.rangePrev} label="vs previous" />
          </p>
        </div>
        <RangeNav range={range} label="Waitlist chart range" />
      </div>
      <BarChart data={data} labelEvery={LABEL_EVERY[range]} />
    </div>
  );
}
