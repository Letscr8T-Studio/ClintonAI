import type { FunnelStep } from "@/lib/owner-users";
import { SectionTitle } from "../Headings";
import { percent } from "../format";
import { card } from "../styles";

type Props = { steps: FunnelStep[]; total: number; href?: string; className?: string };

/** How far people get, step by step, each out of everyone who signed up. */
export function Funnel({ steps, total, href, className = "" }: Props) {
  return (
    <section aria-label="How far people get" className={`${card} p-4 sm:p-5 ${className}`}>
      <SectionTitle
        title="How far people get"
        sub="Each step out of everyone who signed up"
        href={href}
        cta="All users"
      />
      <ol className="m-0 list-none space-y-3 p-0">
        {steps.map((step) => {
          const pct = percent(step.count, total);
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
  );
}
