import type { Metadata } from "next";
import { ActivityChartCard } from "@/components/owner/app/ActivityChartCard";
import { AppHero } from "@/components/owner/app/AppHero";
import { AppKpis } from "@/components/owner/app/AppKpis";
import { PageHeader } from "@/components/owner/Headings";
import { KpiGrid } from "@/components/owner/overview/KpiGrid";
import { OverviewHero } from "@/components/owner/overview/OverviewHero";
import { SignupsChartCard } from "@/components/owner/overview/SignupsChartCard";
import { RecentSignups, TopSources } from "@/components/owner/overview/SourcesAndRecent";
import { SurveyFunnel } from "@/components/owner/overview/SurveyFunnel";
import { RangeNav } from "@/components/owner/RangeNav";
import { Funnel } from "@/components/owner/users/Funnel";
import { buildAppOverview } from "@/lib/owner-app";
import { summarizeUsers } from "@/lib/owner-users";
import { DAY_MS, greeting } from "@/lib/time";
import { requireAdmin } from "@/server/auth/admin";
import { getAppStats, listAppUsers, listSentDaily } from "@/server/owner/repository";
import { buildAnalytics, parseRange } from "@/server/waitlist/analytics";
import { listAllSignups } from "@/server/waitlist/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Overview" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** The app first (users, sending, Safe Send, mistakes caught), then the waitlist below it. */
export default async function OverviewPage({ searchParams }: Props) {
  const { email } = await requireAdmin("view dashboard");
  const range = parseRange((await searchParams).range);
  // Rendered per request, so "now" is the time of this visit.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const [signups, users, sent, stats] = await Promise.all([
    listAllSignups(),
    listAppUsers(),
    // Twice the range plus a day, so the chart can compare with the range before it.
    listSentDaily(new Date(now - (range * 2 + 1) * DAY_MS)),
    getAppStats(),
  ]);
  const a = buildAnalytics(signups, range, now);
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

      <h2 className="mt-12 mb-4 font-display text-2xl font-bold tracking-tight">Waitlist</h2>
      <OverviewHero a={a} />
      <KpiGrid a={a} />
      <section aria-label="Signups over time" className="mt-4 grid gap-4 lg:grid-cols-3">
        <SignupsChartCard a={a} range={range} />
        <SurveyFunnel a={a} />
      </section>
      <section aria-label="Sources and latest signups" className="mt-4 grid gap-4 lg:grid-cols-5">
        <TopSources a={a} />
        <RecentSignups a={a} />
      </section>
    </>
  );
}
