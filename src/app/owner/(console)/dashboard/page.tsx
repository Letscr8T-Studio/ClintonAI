import type { Metadata } from "next";
import { ActivityChartCard } from "@/components/owner/app/ActivityChartCard";
import { AppHero } from "@/components/owner/app/AppHero";
import { AppKpis } from "@/components/owner/app/AppKpis";
import { PageHeader } from "@/components/owner/Headings";
import { RangeNav } from "@/components/owner/RangeNav";
import { Funnel } from "@/components/owner/users/Funnel";
import { buildAppOverview } from "@/lib/owner-app";
import { summarizeUsers } from "@/lib/owner-users";
import { parseRange } from "@/lib/range";
import { DAY_MS, greeting } from "@/lib/time";
import { requireAdmin } from "@/server/auth/admin";
import { getAppStats, listAppUsers, listSentDaily } from "@/server/owner/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Overview" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** How the app is doing: users, sending, Safe Send and mistakes caught. */
export default async function OverviewPage({ searchParams }: Props) {
  const { email } = await requireAdmin("view dashboard");
  const range = parseRange((await searchParams).range);
  // Rendered per request, so "now" is the time of this visit.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const [users, sent, stats] = await Promise.all([
    listAppUsers(),
    // Twice the range plus a day, so the chart can compare with the range before it.
    listSentDaily(new Date(now - (range * 2 + 1) * DAY_MS)),
    getAppStats(),
  ]);
  const o = buildAppOverview(users, sent, stats, range, now);
  const funnel = summarizeUsers(users, now).funnel;

  return (
    <>
      <PageHeader eyebrow={`${greeting()}, ${(email ?? "").split("@")[0]}`} title="Overview">
        <RangeNav range={range} />
      </PageHeader>

      <AppHero o={o} />
      <AppKpis o={o} />
      <section aria-label="Activity over time" className="mt-4 grid gap-4 lg:grid-cols-2">
        <ActivityChartCard title="New users" unit="new users" s={o.newUsers} range={range} />
        <ActivityChartCard title="Emails sent" unit="emails" s={o.emailsSent} range={range} />
      </section>
      <Funnel steps={funnel} total={o.users.total} href="/owner/users" className="mt-4" />
    </>
  );
}
