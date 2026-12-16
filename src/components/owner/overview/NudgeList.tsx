import type { Nudge } from "@/lib/owner-stages";
import { timeAgo } from "@/lib/time";
import { Empty, SectionTitle } from "../Headings";
import { EmailLink, PersonLink } from "../shared/PersonLink";
import { card } from "../styles";

const urgent = new Set(["Payment failing", "Gmail disconnected"]);

/** People stuck at a step or with something broken: who a founder should email today. */
export function NudgeList({ items, now, max = 8 }: { items: Nudge[]; now: number; max?: number }) {
  return (
    <section aria-label="Needs a nudge" className={`${card} p-4 sm:p-5`}>
      <SectionTitle
        title="Needs a nudge"
        sub={
          items.length
            ? `${items.length} ${items.length === 1 ? "person" : "people"} stuck or with a problem`
            : undefined
        }
        href={items.length > max ? "/owner/users" : undefined}
        cta="All users"
      />
      {items.length ? (
        <ul className="m-0 list-none divide-y divide-line p-0">
          {items.slice(0, max).map(({ user, reason }) => (
            <li key={user.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <PersonLink id={user.id} email={user.email} name={user.name} />
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    urgent.has(reason) ? "bg-danger-bg text-danger-ink" : "bg-amber-bg text-amber-ink"
                  }`}
                >
                  {reason}
                </span>
                <span className="text-[11px] text-subtle">joined {timeAgo(user.signedUpAt, now)}</span>
              </div>
              <EmailLink email={user.email} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Nobody is stuck right now.</Empty>
      )}
    </section>
  );
}
