import { DAY_MS, lagosDay } from "@/lib/time";
import type { ActiveWeek, AppUser } from "@/types/owner-users";

// Founders console → Analytics → weekly retention: of the people who signed up in a week, how many
// wrote or checked an email in that week and each week after. Weeks start on Monday, Lagos time.

export type Cohort = { week: string; size: number; weeks: number[] };

/** The Lagos Monday of the week `iso` falls in, as "2026-12-14". */
export function mondayOf(iso: string | number): string {
  const day = lagosDay(new Date(iso));
  const d = new Date(`${day}T00:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - back * DAY_MS).toISOString().slice(0, 10);
}

const addWeeks = (week: string, n: number) =>
  new Date(Date.parse(`${week}T00:00:00Z`) + n * 7 * DAY_MS).toISOString().slice(0, 10);

/** The last `count` sign-up weeks, newest first. `weeks[i]` = share (0-100) active i weeks later. */
export function cohorts(users: AppUser[], active: ActiveWeek[], now: number, count = 8): Cohort[] {
  const thisWeek = mondayOf(now);
  const seen = new Set(active.map((a) => `${a.userId}|${a.week}`));
  const byWeek = new Map<string, AppUser[]>();
  for (const u of users) {
    const w = mondayOf(u.signedUpAt);
    byWeek.set(w, [...(byWeek.get(w) ?? []), u]);
  }
  return Array.from({ length: count }, (_, i) => {
    const week = addWeeks(thisWeek, -i);
    const people = byWeek.get(week) ?? [];
    const weeks = Array.from({ length: i + 1 }, (_, k) => {
      const w = addWeeks(week, k);
      const n = people.filter((u) => seen.has(`${u.id}|${w}`)).length;
      return people.length ? Math.round((100 * n) / people.length) : 0;
    });
    return { week, size: people.length, weeks };
  });
}
