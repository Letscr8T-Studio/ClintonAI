import type { Metadata } from "next";
import { ActivityChartCard } from "@/components/owner/app/ActivityChartCard";
import { AppHero } from "@/components/owner/app/AppHero";
import { AppKpis } from "@/components/owner/app/AppKpis";
import { PageHeader } from "@/components/owner/Headings";
import { NudgeList } from "@/components/owner/overview/NudgeList";
import { RecentFeed } from "@/components/owner/overview/RecentFeed";
import { RangeNav } from "@/components/owner/RangeNav";
import { buildAppOverview } from "@/lib/owner-app";
import { nudges } from "@/lib/owner-stages";
import { parseRange } from "@/lib/range";
import { DAY_MS, greeting } from "@/lib/time";
import { requireAdmin } from "@/server/auth/admin";
import { getAppStats, listRecent, listSentDaily } from "@/server/owner/activity";
import { listAppUsers } from "@/server/owner/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Overview" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** How the app is doing today: headline numbers, who needs a nudge, and what just happened. */
export default async function OverviewPage({ searchParams }: Props) {
  const { email } = await requireAdmin("view dashboard");
  const range = parseRange((await searchParams).range);
  // Rendered per request, so "now" is the time of this visit.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const [users, sent, stats, recent] = await Promise.all([
    listAppUsers(),
    // Twice the range plus a day, so the chart can compare with the range before it.
    listSentDaily(new Date(now - (range * 2 + 1) * DAY_MS)),
    getAppStats(),
    listRecent(40),
  ]);
  const o = buildAppOverview(users, sent, stats, range, now);

  return (
    <>
      <PageHeader eyebrow={`${greeting()}, ${(email ?? "").split("@")[0]}`} title="Overview">
        <RangeNav range={range} />
      </PageHeader>

      <AppHero o={o} />
      <AppKpis o={o} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <NudgeList items={nudges(users, now)} now={now} />
        <RecentFeed events={recent} now={now} />
      </div>
      <section aria-label="Activity over time" className="mt-4 grid gap-4 lg:grid-cols-2">
        <ActivityChartCard title="New users" unit="new users" s={o.newUsers} range={range} />
        <ActivityChartCard title="Emails sent" unit="emails" s={o.emailsSent} range={range} />
      </section>
    </>
  );
}
