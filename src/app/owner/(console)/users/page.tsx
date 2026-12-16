import type { Metadata } from "next";
import { PageHeader } from "@/components/owner/Headings";
import { UsersFilters } from "@/components/owner/users/UsersFilters";
import { UsersSummary } from "@/components/owner/users/UsersSummary";
import { UsersTable } from "@/components/owner/users/UsersTable";
import { STAGES, stageKey, type StageKey } from "@/lib/owner-stages";
import { summarizeUsers } from "@/lib/owner-users";
import { requireAdmin } from "@/server/auth/admin";
import { listAppUsers } from "@/server/owner/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Users" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Everyone who signed up: filter by how far they got, search, and open anyone's page. */
export default async function UsersPage({ searchParams }: Props) {
  await requireAdmin("view users");
  const params = await searchParams;
  const users = await listAppUsers();
  // Rendered per request, so "now" is the time of this visit.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const stage = STAGES.some((s) => s.key === one(params.stage)) ? (one(params.stage) as StageKey) : null;
  const q = one(params.q).trim().slice(0, 100);
  const needle = q.toLowerCase();
  const counts = Object.fromEntries(STAGES.map((s) => [s.key, 0])) as Record<StageKey, number>;
  for (const u of users) counts[stageKey(u)] += 1;
  const shown = users.filter(
    (u) =>
      (!stage || stageKey(u) === stage) &&
      (!needle || u.email.toLowerCase().includes(needle) || (u.name ?? "").toLowerCase().includes(needle)),
  );

  return (
    <>
      <PageHeader eyebrow="Everyone using the app" title="Users" />
      <UsersSummary s={summarizeUsers(users, now)} />
      <UsersFilters counts={counts} total={users.length} stage={stage} q={q} />
      <UsersTable
        users={shown}
        now={now}
        empty={users.length ? "Nobody matches. Try another stage or search." : undefined}
      />
    </>
  );
}
