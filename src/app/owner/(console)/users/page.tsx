import type { Metadata } from "next";
import { PageHeader } from "@/components/owner/Headings";
import { UsersSummary } from "@/components/owner/users/UsersSummary";
import { UsersTable } from "@/components/owner/users/UsersTable";
import { summarizeUsers } from "@/lib/owner-users";
import { requireAdmin } from "@/server/auth/admin";
import { listAppUsers } from "@/server/owner/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Users" };

/** Everyone who signed up to the app (the waitlist is under Signups). */
export default async function UsersPage() {
  await requireAdmin("view users");
  const users = await listAppUsers();
  // Rendered per request, so "now" is the time of this visit.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <>
      <PageHeader eyebrow="Everyone using the app" title="Users" />
      <UsersSummary s={summarizeUsers(users, now)} />
      <UsersTable users={users} now={now} />
    </>
  );
}
