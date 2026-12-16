import type { AppUser } from "@/types/owner-users";
import { Empty, SectionTitle } from "../Headings";
import { EmailLink, PersonLink } from "../shared/PersonLink";
import { card } from "../styles";

type Row = { user: AppUser; note: string };
type Props = { title: string; sub?: string; rows: Row[]; empty: string; email?: boolean };

/** A short list of people with one line about each: who pays, who has a pass, who to upsell. */
export function PeopleList({ title, sub, rows, empty, email = false }: Props) {
  return (
    <section aria-label={title} className={`${card} p-4 sm:p-5`}>
      <SectionTitle title={title} sub={sub} />
      {rows.length ? (
        <ul className="m-0 list-none divide-y divide-line p-0">
          {rows.map(({ user, note }) => (
            <li key={user.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <PersonLink id={user.id} email={user.email} name={user.name} />
              </div>
              <span className="shrink-0 text-right text-xs text-muted">{note}</span>
              {email ? <EmailLink email={user.email} /> : null}
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{empty}</Empty>
      )}
    </section>
  );
}
