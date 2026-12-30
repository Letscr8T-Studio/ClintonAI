import type { FeedbackItem } from "@/types/feedback";
import { formatLagos, timeAgo } from "@/lib/time";
import { Empty } from "../Headings";
import { EmailLink, PersonLink } from "../shared/PersonLink";
import { card } from "../styles";

/** What users told us, newest first, with who said it and a way to reply. */
export function FeedbackList({ items, now }: { items: FeedbackItem[]; now: number }) {
  if (!items.length)
    return (
      <div className={`${card} p-6`}>
        <Empty>
          No feedback yet. It arrives from the account menu&apos;s &ldquo;Send feedback&rdquo; and the
          extension.
        </Empty>
      </div>
    );
  return (
    <ol className="m-0 flex list-none flex-col gap-3 p-0">
      {items.map((f) => (
        <li key={f.id} className={`${card} p-4 sm:p-5`}>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <PersonLink id={f.userId} email={f.email} name={f.name} />
            </div>
            <EmailLink email={f.email} label="Reply" />
          </div>
          <p className="m-0 mt-3 text-sm whitespace-pre-wrap text-ink">{f.message}</p>
          <p className="m-0 mt-3 text-xs text-subtle">
            <time dateTime={f.at} title={formatLagos(f.at)}>
              {timeAgo(f.at, now)}
            </time>
            {" · "}
            {f.via === "extension" ? "from the Chrome extension" : "from the web app"}
            {f.page ? ` · ${f.page}` : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}
