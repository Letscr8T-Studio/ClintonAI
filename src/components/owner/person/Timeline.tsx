import { formatLagos, timeAgo } from "@/lib/time";
import type { AppUser } from "@/types/owner-users";
import { SectionTitle } from "../Headings";
import { card } from "../styles";

type Step = { label: string; at: string | null; missing?: string };

/** Their journey, oldest first: what they've done and the next step they haven't. */
export function Timeline({ user, now }: { user: AppUser; now: number }) {
  const steps: Step[] = [
    { label: "Signed up", at: user.signedUpAt },
    { label: "Finished the welcome tour", at: user.onboardedAt, missing: "Hasn't finished the tour" },
    { label: "Connected Gmail", at: user.gmailConnectedAt, missing: "Hasn't connected Gmail" },
    { label: "Sent their first email", at: user.firstSentAt, missing: "Hasn't sent an email" },
    { label: "Last email sent", at: user.emailsSent > 1 ? user.lastSentAt : null },
    { label: "Last AI check", at: user.lastCheckAt },
    {
      label: "Last used the Gmail extension",
      at: user.extensionSeenAt,
      missing: "Hasn't used the extension",
    },
    { label: "Last signed in", at: user.lastSignInAt },
  ];
  const done = steps.filter((s) => s.at).sort((a, b) => Date.parse(a.at!) - Date.parse(b.at!));
  const todo = steps.filter((s) => !s.at && s.missing);
  return (
    <section aria-label="Timeline" className={`${card} p-4 sm:p-5`}>
      <SectionTitle title="Timeline" sub="Lagos time" />
      <ol className="m-0 list-none space-y-0 border-l-2 border-line p-0 pl-4">
        {done.map((s) => (
          <li key={s.label} className="relative pb-4">
            <span
              aria-hidden="true"
              className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-brand"
            />
            <p className="m-0 text-sm font-semibold text-ink">{s.label}</p>
            <p className="m-0 text-xs text-muted">
              <time dateTime={s.at!}>{formatLagos(s.at!)}</time> · {timeAgo(s.at!, now)}
            </p>
          </li>
        ))}
        {todo.map((s) => (
          <li key={s.label} className="relative pb-4">
            <span
              aria-hidden="true"
              className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-line-strong bg-white"
            />
            <p className="m-0 text-sm text-subtle">{s.missing}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
