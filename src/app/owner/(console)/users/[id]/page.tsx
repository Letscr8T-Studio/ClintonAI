import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionTitle } from "@/components/owner/Headings";
import { DeleteUser } from "@/components/owner/person/DeleteUser";
import { PersonHeader } from "@/components/owner/person/PersonHeader";
import { PersonNumbers } from "@/components/owner/person/PersonNumbers";
import { Timeline } from "@/components/owner/person/Timeline";
import { card } from "@/components/owner/styles";
import { PlanCell } from "@/components/owner/users/PlanCell";
import { formatPlanDate } from "@/lib/plan-status";
import { requireAdmin } from "@/server/auth/admin";
import { getAppUser } from "@/server/owner/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Person" };

type Props = { params: Promise<{ id: string }> };

/** One person: their journey, what they've done, and their plan. Counts and dates only. */
export default async function PersonPage({ params }: Props) {
  const { id } = await params;
  await requireAdmin(`view user ${id}`);
  const user = /^[0-9a-f-]{36}$/i.test(id) ? await getAppUser(id) : null;
  if (!user) notFound();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <>
      <PersonHeader user={user} now={now} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Timeline user={user} now={now} />
        <div className="flex flex-col gap-4">
          <section aria-label="Plan" className={`${card} p-4 sm:p-5`}>
            <SectionTitle title="Plan" />
            <PlanCell user={user} now={now} />
            {user.billingPeriodEnd ? (
              <p className="m-0 mt-2 text-xs text-muted">
                Paid period ends {formatPlanDate(user.billingPeriodEnd)}
                {user.billingStatus ? ` · Bachs status: ${user.billingStatus}` : ""}
              </p>
            ) : null}
          </section>
          <PersonNumbers user={user} now={now} />
          <DeleteUser userId={user.id} email={user.email} />
        </div>
      </div>
    </>
  );
}
