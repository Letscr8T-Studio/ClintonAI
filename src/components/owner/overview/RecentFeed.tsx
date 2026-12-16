import { timeAgo } from "@/lib/time";
import type { RecentEvent, RecentKind } from "@/types/owner-users";
import { Empty, SectionTitle } from "../Headings";
import { PersonLink } from "../shared/PersonLink";
import { card } from "../styles";

const words: Record<RecentKind, string> = {
  signed_up: "signed up",
  finished_tour: "finished the tour",
  connected_gmail: "connected Gmail",
  sent: "sent an email",
  cancelled: "cancelled an email in time",
  withdrawn: "withdrew a Safe Send",
  failed: "had an email fail",
};

const dots: Record<RecentKind, string> = {
  signed_up: "bg-brand-light",
  finished_tour: "bg-brand-soft",
  connected_gmail: "bg-brand",
  sent: "bg-brand-deep",
  cancelled: "bg-amber-dot",
  withdrawn: "bg-amber-dot",
  failed: "bg-danger",
};

function detail(e: RecentEvent): string | null {
  if (e.kind !== "sent") return null;
  const bits = [e.safeSend ? "Safe Send" : null, e.via === "extension" ? "from Gmail" : "from the web"];
  return bits.filter(Boolean).join(" · ");
}

/** What just happened in the app. Who and what only: never to whom or about what. */
export function RecentFeed({ events, now }: { events: RecentEvent[]; now: number }) {
  return (
    <section aria-label="Latest activity" className={`${card} p-4 sm:p-5`}>
      <SectionTitle title="Latest activity" sub="Sign-ups, Gmail connects and emails, newest first" />
      {events.length ? (
        <ol className="m-0 max-h-[460px] list-none space-y-3 overflow-y-auto p-0 pr-1">
          {events.map((e, i) => (
            <li key={`${e.at}-${e.kind}-${i}`} className="flex items-start gap-3">
              <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${dots[e.kind]}`} />
              <div className="min-w-0 flex-1 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-1.5">
                  <PersonLink id={e.userId} email={e.email} name={e.name} compact />
                  <span className="text-body">{words[e.kind]}</span>
                </div>
                {detail(e) ? <p className="m-0 text-xs text-muted">{detail(e)}</p> : null}
              </div>
              <time dateTime={e.at} className="shrink-0 text-xs text-subtle">
                {timeAgo(e.at, now)}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <Empty />
      )}
    </section>
  );
}
