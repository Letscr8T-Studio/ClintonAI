import type { Metadata } from "next";
import { PageHeader } from "@/components/owner/Headings";
import { PeopleList } from "@/components/owner/revenue/PeopleList";
import { Kpi } from "@/components/owner/shared/Kpi";
import { planCopy } from "@/content/app/usage";
import { buildRevenue } from "@/lib/owner-revenue";
import { formatPlanDate } from "@/lib/plan-status";
import { PRO_MONTHLY_USD } from "@/lib/plans";
import { requireAdmin } from "@/server/auth/admin";
import { listAppUsers } from "@/server/owner/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Revenue" };

const date = (iso: string | null) => (iso ? formatPlanDate(iso) : "no end date");

/** Who pays and what it adds up to, passes given, and Free users most likely to upgrade. */
export default async function RevenuePage() {
  await requireAdmin("view revenue");
  const users = await listAppUsers();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const r = buildRevenue(users, now);
  const kinds = (ks: (keyof typeof planCopy.kinds)[]) => ks.map((k) => planCopy.kinds[k]).join(", ");

  return (
    <>
      <PageHeader eyebrow={`Pro is $${PRO_MONTHLY_USD} a month, through Bachs`} title="Revenue" />
      <section aria-label="Revenue numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Monthly revenue"
          value={`$${r.mrr.toLocaleString()}`}
          note="Paid Pro plans still renewing"
        />
        <Kpi
          label="Paying"
          value={r.paying.length}
          note={`${r.cancelling.length} cancelling at period end`}
        />
        <Kpi
          label="Payment failing"
          value={r.pastDue.length}
          note="Bachs is retrying their card"
          tone={r.pastDue.length ? "warn" : "default"}
        />
        <Kpi label="On a pass" value={r.passes.length} note="Pro or Business given by a founder" />
      </section>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <PeopleList
          title="Upgrade leads"
          sub="Free people at (or close to) a monthly limit"
          rows={r.leads.map((l) => ({
            user: l.user,
            note: l.full.length ? `At limit: ${kinds(l.full)}` : `Near limit: ${kinds(l.near)}`,
          }))}
          empty="Nobody is near a Free limit this month."
          email
        />
        <PeopleList
          title="Paying"
          rows={r.paying.map((u) => ({
            user: u,
            note:
              u.billingStatus === "past_due"
                ? "Payment failing"
                : `${u.billingCancelAtPeriodEnd ? "Ends" : "Renews"} ${date(u.billingPeriodEnd)}`,
          }))}
          empty="No paying customers yet."
        />
        <PeopleList
          title="Passes"
          sub="Given in Users → Plan"
          rows={r.passes.map((u) => ({
            user: u,
            note: `${u.plan} · until ${date(u.planUntil)}${u.planNote ? ` · ${u.planNote}` : ""}`,
          }))}
          empty="No passes given."
        />
      </div>
    </>
  );
}
