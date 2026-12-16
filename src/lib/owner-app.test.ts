import { describe, expect, it } from "vitest";
import type { AppStats, AppUser } from "@/types/owner-users";
import { buildAppOverview, lastDays, series } from "./owner-app";
import { appUserExtras } from "@/test/owner-fixtures";

const NOW = Date.parse("2026-12-01T12:00:00Z"); // 13:00 in Lagos
const iso = (daysAgo: number) => new Date(NOW - daysAgo * 86_400_000).toISOString();

const user = (over: Partial<AppUser> = {}): AppUser => ({
  id: "u",
  email: "a@x.co",
  name: null,
  signedUpAt: iso(40),
  lastSignInAt: null,
  onboardedAt: null,
  gmail: null,
  gmailStatus: null,
  emailsSent: 0,
  emailsCancelled: 0,
  safeSends: 0,
  withdrawn: 0,
  checksRun: 0,
  mistakesCaught: 0,
  firstSentAt: null,
  lastSentAt: null,
  hasBrand: false,
  hasSignature: false,
  plan: "free",
  planUntil: null,
  planNote: null,
  ...appUserExtras,
  ...over,
});

const stats: AppStats = {
  safeSendPeople: 4,
  safeSendOpened: 3,
  checksRun: 10,
  checksFlagging: 4,
  findingsFlagged: 6,
  findingsFixed: 3,
  findingsDismissed: 1,
};

describe("series", () => {
  it("fills every day in the range, oldest first, and compares with the range before", () => {
    const days = lastDays(14, NOW);
    expect(days.at(-1)).toBe("2026-12-01");
    const s = series(
      new Map([
        [days[13]!, 2],
        [days[10]!, 1],
        [days[3]!, 5],
      ]),
      7,
      NOW,
    );
    expect(s.daily).toHaveLength(7);
    expect(s.daily.at(-1)).toEqual({ day: "2026-12-01", count: 2 });
    expect(s.total).toBe(3);
    expect(s.prev).toBe(5);
  });
});

describe("buildAppOverview", () => {
  const users = [
    user({ signedUpAt: iso(0), lastSignInAt: iso(0) }),
    user({
      signedUpAt: iso(3),
      gmail: "b@gmail.com",
      gmailStatus: "active",
      emailsSent: 4,
      safeSends: 1,
      withdrawn: 1,
      emailsCancelled: 2,
      lastSentAt: iso(1),
    }),
    user({ gmail: "c@gmail.com", gmailStatus: "revoked", emailsSent: 1 }),
  ];
  const sent = [
    { day: "2026-11-30", sent: 3, safeSends: 1 },
    { day: "2026-11-20", sent: 2, safeSends: 0 },
  ];
  const o = buildAppOverview(users, sent, stats, 7, NOW);

  it("counts users: total, today, this week, active, and a running total", () => {
    expect(o.users).toMatchObject({ total: 3, today: 1, week: 2, active: 2 });
    expect(o.users.cumulative).toHaveLength(30);
    expect(o.users.cumulative.at(-1)).toBe(3);
  });

  it("works out Gmail, sending, Safe Send and checks, with rates", () => {
    expect(o.gmail).toEqual({ connected: 1, share: 33 }); // revoked Gmail isn't connected
    expect(o.sending).toEqual({ total: 5, week: 3, senders: 2 });
    expect(o.safeSend).toEqual({ sent: 1, people: 4, opened: 3, openRate: 75, withdrawn: 1 });
    expect(o.checks).toEqual({ run: 10, flagging: 4, flagged: 6, fixed: 3, fixRate: 75 });
    expect(o.cancelled).toBe(2);
  });

  it("charts emails sent per day over the range", () => {
    expect(o.emailsSent.total).toBe(3);
    expect(o.emailsSent.prev).toBe(2);
    expect(o.newUsers.total).toBe(2);
  });

  it("copes with no one at all", () => {
    const empty = buildAppOverview(
      [],
      [],
      { ...stats, safeSendPeople: 0, findingsFixed: 0, findingsDismissed: 0 },
      30,
      NOW,
    );
    expect(empty.gmail.share).toBe(0);
    expect(empty.safeSend.openRate).toBe(0);
    expect(empty.checks.fixRate).toBe(0);
  });
});
