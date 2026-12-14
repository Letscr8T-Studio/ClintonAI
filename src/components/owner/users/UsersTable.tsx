import { lastActive, stageOf } from "@/lib/owner-users";
import { timeAgo } from "@/lib/time";
import type { AppUser } from "@/types/owner-users";
import { planPassCopy } from "@/content/owner";
import { card } from "../styles";
import { PlanCell } from "./PlanCell";

const th = "px-3 py-2.5 text-left text-xs font-semibold whitespace-nowrap text-muted";
const td = "px-3 py-3 align-top text-sm whitespace-nowrap";
const num = `${td} text-right tabular-nums`;

/** Everyone who signed up, newest first: who they are, their plan, how far they got, and how much they use it. */
export function UsersTable({ users, now }: { users: AppUser[]; now: number }) {
  if (!users.length) {
    return <p className={`${card} mt-4 p-6 text-sm text-muted`}>Nobody has signed up to the app yet.</p>;
  }
  const ago = (iso: string | null) => (iso ? timeAgo(iso, now) : "—");
  return (
    <section aria-labelledby="people-h" className={`${card} mt-4`}>
      <h2 id="people-h" className="m-0 px-4 pt-4 font-display text-lg font-bold tracking-tight sm:px-5">
        People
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
              <th scope="col" className={th}>
                Person
              </th>
              <th scope="col" className={th}>
                {planPassCopy.column}
              </th>
              <th scope="col" className={th}>
                Stage
              </th>
              <th scope="col" className={th}>
                Gmail
              </th>
              <th scope="col" className={`${th} text-right`}>
                Sent
              </th>
              <th scope="col" className={`${th} text-right`}>
                Safe Send
              </th>
              <th scope="col" className={`${th} text-right`}>
                Caught
              </th>
              <th scope="col" className={`${th} text-right`}>
                Cancelled
              </th>
              <th scope="col" className={th}>
                Joined
              </th>
              <th scope="col" className={th}>
                Last active
              </th>
              <th scope="col" className={th}>
                Set up
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <span className="block font-semibold text-ink">{u.name || u.email.split("@")[0]}</span>
                  <span className="block text-xs text-muted">{u.email}</span>
                </td>
                <td className={td}>
                  <PlanCell user={u} now={now} />
                </td>
                <td className={td}>{stageOf(u)}</td>
                <td className={`${td} text-muted`}>
                  {u.gmail ? `${u.gmail}${u.gmailStatus === "active" ? "" : " (disconnected)"}` : "—"}
                </td>
                <td className={num}>{u.emailsSent}</td>
                <td className={num}>{u.safeSends}</td>
                <td className={num}>{u.mistakesCaught}</td>
                <td className={num}>{u.emailsCancelled}</td>
                <td className={`${td} text-muted`}>{ago(u.signedUpAt)}</td>
                <td className={`${td} text-muted`}>{ago(lastActive(u))}</td>
                <td className={`${td} text-xs text-muted`}>
                  {[u.hasSignature && "Signature", u.hasBrand && "Branded page"]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
