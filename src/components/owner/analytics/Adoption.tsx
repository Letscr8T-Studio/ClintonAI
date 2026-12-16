import type { Adoption as Row } from "@/lib/owner-analytics";
import { Empty, SectionTitle } from "../Headings";
import { percent } from "../format";
import { card } from "../styles";

/** Which features people who send actually use. */
export function Adoption({ rows, extensionShare }: { rows: Row[]; extensionShare: number }) {
  const senders = rows[0]?.of ?? 0;
  return (
    <section aria-label="What senders use" className={`${card} p-4 sm:p-5`}>
      <SectionTitle
        title="What senders use"
        sub={`Out of the ${senders} ${senders === 1 ? "person" : "people"} who have sent an email`}
      />
      {senders ? (
        <ul className="m-0 list-none space-y-3 p-0">
          {rows.map((r) => {
            const pct = percent(r.count, r.of);
            return (
              <li key={r.key}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-ink">{r.label}</span>
                  <span className="text-muted tabular-nums">
                    {r.count} <span className="text-subtle">· {pct}%</span>
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-brand-wash">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>Nobody has sent an email yet.</Empty>
      )}
      <p className="m-0 mt-4 border-t border-line pt-3 text-xs text-muted">
        <span className="font-semibold text-ink">{extensionShare}%</span> of emails in this range were written
        in Gmail with the extension.
      </p>
    </section>
  );
}
