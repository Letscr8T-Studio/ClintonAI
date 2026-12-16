import { describe, expect, it } from "vitest";
import { makeAppUser as user } from "@/test/owner-fixtures";
import type { ActiveWeek, DailyRow } from "@/types/owner-users";
import { buildAnalytics, formatHours, median } from "./owner-analytics";
import { cohorts, mondayOf } from "./owner-retention";

const NOW = Date.parse("2026-12-16T12:00:00Z"); // a Wednesday
const row = (day: string, over: Partial<DailyRow> = {}): DailyRow => ({
  day,
  signups: 0,
  gmailConnected: 0,
  sent: 0,
  safeSends: 0,
  viaExtension: 0,
  cancelled: 0,
  withdrawn: 0,
  checks: 0,
  activeUsers: 0,
  ...over,
});

describe("buildAnalytics", () => {
  const users = [
    user({
      id: "a",
      signedUpAt: "2026-12-10T10:00:00Z",
      gmail: "a@g.co",
      gmailConnectedAt: "2026-12-10T11:00:00Z",
      emailsSent: 6,
      firstSentAt: "2026-12-10T13:00:00Z",
      viaExtension: 6,
      safeSends: 1,
    }),
    user({
      id: "b",
      signedUpAt: "2026-12-11T10:00:00Z",
      gmail: "b@g.co",
      gmailConnectedAt: "2026-12-11T10:30:00Z",
      emailsSent: 1,
      firstSentAt: "2026-12-12T10:00:00Z",
    }),
    user({ id: "c", signedUpAt: "2026-12-12T10:00:00Z" }),
    user({ id: "d", signedUpAt: "2026-12-13T10:00:00Z" }),
  ];
  const a = buildAnalytics(
    [
      row("2026-12-15", { signups: 2, sent: 4, viaExtension: 3 }),
      row("2026-12-16", { sent: 4, viaExtension: 1, activeUsers: 2 }),
    ],
    users,
    7,
    NOW,
  );

  it("charts each day and the share of emails sent from Gmail", () => {
    expect(a.charts.signups.total).toBe(2);
    expect(a.charts.sent.daily.at(-1)).toEqual({ day: "2026-12-16", count: 4 });
    expect(a.extensionShare).toBe(50);
  });

  it("shows each funnel step against the one before and against everyone", () => {
    expect(a.steps.map((s) => [s.key, s.count, s.ofPrev, s.ofAll])).toEqual([
      ["signed_up", 4, 100, 100],
      ["gmail", 2, 50, 50],
      ["sent", 2, 100, 50],
      ["second", 1, 50, 25],
      ["regular", 1, 100, 25],
    ]);
    expect(a.medianHours).toEqual({ gmail: 0.75, firstSend: 13.5 });
  });

  it("counts feature use among people who send", () => {
    const of = Object.fromEntries(a.adoption.map((x) => [x.key, [x.count, x.of]]));
    expect(of.extension).toEqual([1, 2]);
    expect(of.safe_send).toEqual([1, 2]);
  });

  it("formats medians and durations for people", () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(formatHours(0.4)).toBe("24 min");
    expect(formatHours(13.5)).toBe("14 h");
    expect(formatHours(72)).toBe("3 days");
  });
});

describe("cohorts", () => {
  it("groups people by sign-up week and shows who came back each week", () => {
    expect(mondayOf(NOW)).toBe("2026-12-14");
    const users = [
      user({ id: "a", signedUpAt: "2026-12-08T10:00:00Z" }),
      user({ id: "b", signedUpAt: "2026-12-09T10:00:00Z" }),
      user({ id: "c", signedUpAt: "2026-12-15T10:00:00Z" }),
    ];
    const weeks: ActiveWeek[] = [
      { userId: "a", week: "2026-12-07" },
      { userId: "b", week: "2026-12-07" },
      { userId: "a", week: "2026-12-14" },
    ];
    const [now, last] = cohorts(users, weeks, NOW, 2);
    expect(now).toEqual({ week: "2026-12-14", size: 1, weeks: [0] });
    expect(last).toEqual({ week: "2026-12-07", size: 2, weeks: [100, 50] });
  });
});
