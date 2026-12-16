import { PLAN_LIMITS, currentPlan, isUnlimited, USAGE_KINDS } from "@/lib/plans";
import { planCopy } from "@/content/app/usage";
import type { AppUser } from "@/types/owner-users";
import { SectionTitle } from "../Headings";
import { card } from "../styles";

/** Everything they've done, counted, and this month against their plan's limits. */
export function PersonNumbers({ user, now }: { user: AppUser; now: number }) {
  const plan = currentPlan(user, new Date(now));
  const stats: [string, number][] = [
    ["Emails sent", user.emailsSent],
    ["From Gmail (extension)", user.viaExtension],
    ["Safe Sends", user.safeSends],
    ["Withdrawn", user.withdrawn],
    ["Cancelled in time", user.emailsCancelled],
    ["Send later", user.scheduled],
    ["Open tracking", user.tracked],
    ["Waiting in Outbox", user.emailsWaiting],
    ["Failed", user.emailsFailed],
    ["AI checks", user.checksRun],
    ["Mistakes caught", user.mistakesCaught],
  ];
  return (
    <section aria-label="Numbers" className={`${card} p-4 sm:p-5`}>
      <SectionTitle title="What they've done" sub="All time. Counts only, never email content." />
      <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {stats.map(([label, n]) => (
          <div key={label}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd
              className={`m-0 font-display text-xl font-bold tabular-nums ${label === "Failed" && n ? "text-danger-ink" : ""}`}
            >
              {n}
            </dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-5 mb-2 border-t border-line pt-4 text-sm font-semibold text-ink">This month</h3>
      <ul className="m-0 list-none space-y-1.5 p-0 text-sm">
        {USAGE_KINDS.map((k) => (
          <li key={k} className="flex justify-between gap-3">
            <span className="text-body">{planCopy.kinds[k]}</span>
            <span
              className={`tabular-nums ${!isUnlimited(plan) && user.usage[k] >= PLAN_LIMITS[plan][k] ? "font-semibold text-amber-ink" : "text-muted"}`}
            >
              {isUnlimited(plan) ? user.usage[k] : `${user.usage[k]} of ${PLAN_LIMITS[plan][k]}`}
            </span>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-4 text-xs text-muted">
        Set up:{" "}
        {[user.hasSignature && "signature", user.hasBrand && "branded Safe Send page"]
          .filter(Boolean)
          .join(", ") || "nothing yet"}
        {user.gmail ? ` · Gmail: ${user.gmail}${user.gmailStatus === "active" ? "" : " (disconnected)"}` : ""}
      </p>
    </section>
  );
}
