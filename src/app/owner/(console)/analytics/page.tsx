import type { Metadata } from "next";
import { Adoption } from "@/components/owner/analytics/Adoption";
import { Retention } from "@/components/owner/analytics/Retention";
import { StepFunnel } from "@/components/owner/analytics/StepFunnel";
import { ActivityChartCard } from "@/components/owner/app/ActivityChartCard";
import { PageHeader } from "@/components/owner/Headings";
import { RangeNav } from "@/components/owner/RangeNav";
import { buildAnalytics } from "@/lib/owner-analytics";
import { cohorts } from "@/lib/owner-retention";
import { parseRange } from "@/lib/range";
import { DAY_MS } from "@/lib/time";
import { requireAdmin } from "@/server/auth/admin";
import { listActiveWeeks, listDaily } from "@/server/owner/activity";
import { listAppUsers } from "@/server/owner/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Analytics" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Growth and use over time: daily charts, where people drop off, who comes back, what they use. */
export default async function AnalyticsPage({ searchParams }: Props) {
  await requireAdmin("view analytics");
  const range = parseRange((await searchParams).range);
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const [users, daily, weeks] = await Promise.all([
    listAppUsers(),
    listDaily(new Date(now - (range * 2 + 1) * DAY_MS)),
    listActiveWeeks(),
  ]);
  const a = buildAnalytics(daily, users, range, now);
  const chart = (title: string, unit: string, s: typeof a.charts.sent) => (
    <ActivityChartCard title={title} unit={unit} s={s} range={range} />
  );

  return (
    <>
      <PageHeader eyebrow="Growth and use over time" title="Analytics">
        <RangeNav range={range} path="/owner/analytics" />
      </PageHeader>
      <section aria-label="Daily charts" className="grid gap-4 lg:grid-cols-2">
        {chart("Sign-ups", "sign-ups", a.charts.signups)}
        {chart("Active people", "people who wrote or checked an email", a.charts.active)}
        {chart("Emails sent", "emails", a.charts.sent)}
        {chart("AI checks", "checks", a.charts.checks)}
      </section>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <StepFunnel a={a} />
        <Adoption rows={a.adoption} extensionShare={a.extensionShare} />
      </div>
      <div className="mt-4">
        <Retention cohorts={cohorts(users, weeks, now)} />
      </div>
    </>
  );
}
