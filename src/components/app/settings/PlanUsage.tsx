import { Chip } from "@/components/ui/Chip";
import { billingCopy } from "@/content/app/billing";
import { planCopy as copy } from "@/content/app/usage";
import { formatPlanDate, type PlanStatus } from "@/lib/plan-status";
import { formatReset, isUnlimited, type Plan, type UsageKind } from "@/lib/plans";
import { BillingActions } from "./BillingActions";

export type Returned = keyof typeof billingCopy.returned;

type Props = {
  plan: Plan;
  items: { kind: UsageKind; used: number; limit: number }[];
  now?: Date;
  /** Where the plan comes from; null when it couldn't be read. */
  status?: PlanStatus | null;
  /** Paid plans are switched on (Bachs keys set). */
  billing?: boolean;
  /** Back from Bachs checkout. */
  returned?: Returned | null;
};

function statusLine(s: PlanStatus): string | null {
  if (s.pastDue) return billingCopy.pastDue;
  if (s.endsOn) return billingCopy.endsOn(formatPlanDate(s.endsOn));
  if (s.renewsOn) return billingCopy.renews(formatPlanDate(s.renewsOn));
  if (s.source === "pass") {
    const given = billingCopy.pass(s.passNote);
    return s.passUntil ? `${given} ${copy.passUntil(formatPlanDate(s.passUntil))}` : given;
  }
  return null;
}

/** "Your plan": the plan's name, where it comes from, this month's counts, and Upgrade or Manage. */
export function PlanUsage({ plan, items, now, status = null, billing = false, returned = null }: Props) {
  const unlimited = isUnlimited(plan);
  const line = status ? statusLine(status) : null;
  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-line bg-surface p-5 sm:p-6">
      {returned ? (
        <p role="status" className="m-0 rounded-2xl bg-brand-wash p-3.5 text-sm font-medium text-ink">
          {billingCopy.returned[returned]}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Chip tone="brand">{copy.names[plan]}</Chip>
        <span className="text-[13px] text-muted">{copy.resets(formatReset(now))}</span>
      </div>
      {line ? (
        <p className={`m-0 text-sm ${status?.pastDue ? "font-medium text-amber-ink" : "text-body"}`}>
          {line}
        </p>
      ) : null}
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
      {billing && status ? (
        <BillingActions status={status} />
      ) : unlimited ? null : (
        <p className="m-0 text-[13px] text-muted">{copy.upgradeSoon}</p>
      )}
    </div>
  );
}
