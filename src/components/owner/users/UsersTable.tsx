import { isQuiet, lastActive, stageOf, whereOf } from "@/lib/owner-stages";
import { timeAgo } from "@/lib/time";
import type { AppUser } from "@/types/owner-users";
import { planPassCopy } from "@/content/owner";
import { PersonLink } from "../shared/PersonLink";
import { card } from "../styles";
import { PlanCell } from "./PlanCell";

const th = "px-3 py-2.5 text-left text-xs font-semibold whitespace-nowrap text-muted";
const td = "px-3 py-3 align-top text-sm whitespace-nowrap";
const num = `${td} text-right tabular-nums`;
const heads = ["Person", "Stage", planPassCopy.column, "Uses", "Sent", "This month", "Last active", "Joined"];

/** "2/3 Safe Send · 12/20 checks": this month's use of the counted features. */
function month(u: AppUser): string {
  const parts = [
    u.usage.safe_send && `${u.usage.safe_send} Safe Send`,
    u.usage.check && `${u.usage.check} checked`,
    u.usage.rewrite && `${u.usage.rewrite} rewrites`,
  ].filter(Boolean);
  return parts.join(" · ") || "—";
}

type Props = { users: AppUser[]; now: number; empty?: string };

/** People, newest first: how far they got, their plan, where they use it and how much. */
export function UsersTable({ users, now, empty = "Nobody has signed up to the app yet." }: Props) {
  if (!users.length) return <p className={`${card} mt-4 p-6 text-sm text-muted`}>{empty}</p>;
  const ago = (iso: string | null) => (iso ? timeAgo(iso, now) : "—");
  return (
    <section aria-labelledby="people-h" className={`${card} mt-4`}>
      <h2 id="people-h" className="m-0 px-4 pt-4 font-display text-lg font-bold tracking-tight sm:px-5">
        People <span className="text-sm font-medium text-muted">· {users.length}</span>
      </h2>
      <div
        className="mt-2 overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="People table, scrolls sideways"
      >
        <table className="w-full border-collapse">
          <thead className="border-b border-line">
            <tr>
              {heads.map((h) => (
                <th key={h} scope="col" className={h === "Sent" ? `${th} text-right` : th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const stage = stageOf(u);
              return (
                <tr key={u.id} className="border-b border-line last:border-0">
                  <td className={`${td} max-w-[240px]`}>
                    <PersonLink id={u.id} email={u.email} name={u.name} />
                  </td>
                  <td className={td}>
                    <span className="block font-medium text-ink">{stage.label}</span>
                    <span className="block text-xs whitespace-normal text-muted">{stage.hint}</span>
                    {isQuiet(u, now) ? (
                      <span className="mt-1 inline-block rounded-full bg-amber-bg px-2 py-0.5 text-[11px] font-semibold text-amber-ink">
                        Gone quiet
                      </span>
                    ) : null}
                  </td>
                  <td className={td}>
                    <PlanCell user={u} now={now} />
                  </td>
                  <td className={`${td} text-muted`}>{whereOf(u)}</td>
                  <td className={num}>{u.emailsSent}</td>
                  <td className={`${td} text-xs text-muted`}>{month(u)}</td>
                  <td className={`${td} text-muted`}>{ago(lastActive(u))}</td>
                  <td className={`${td} text-muted`}>{ago(u.signedUpAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
