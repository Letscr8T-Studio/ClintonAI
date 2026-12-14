import { Chip } from "@/components/ui/Chip";
import { planCopy as copy } from "@/content/app/usage";
import { formatReset, isUnlimited, type Plan, type UsageKind } from "@/lib/plans";

type Props = { plan: Plan; items: { kind: UsageKind; used: number; limit: number }[]; now?: Date };

/** "Your plan": the plan's name and this month's counts, each with a bar on Free. */
export function PlanUsage({ plan, items, now }: Props) {
  const unlimited = isUnlimited(plan);
  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Chip tone="brand">{copy.names[plan]}</Chip>
        <span className="text-[13px] text-muted">{copy.resets(formatReset(now))}</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
        {items.map(({ kind, used, limit }) => {
          const full = !unlimited && used >= limit;
          return (
            <li key={kind} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-body">{copy.kinds[kind]}</span>
                <span className={full ? "font-semibold text-amber-ink" : "font-semibold text-ink"}>
                  {unlimited ? copy.unlimited(used) : copy.of(Math.min(used, limit), limit)}
                </span>
              </div>
              {unlimited ? null : (
                <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-line-soft">
                  <div
                    className={full ? "h-full rounded-full bg-amber" : "h-full rounded-full bg-brand"}
                    style={{ width: `${Math.min(100, (used / limit) * 100)}%` }}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {unlimited ? null : <p className="m-0 text-[13px] text-muted">{copy.upgradeSoon}</p>}
    </div>
  );
}
