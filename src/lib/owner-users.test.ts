import { describe, expect, it } from "vitest";
import type { AppUser } from "@/types/owner-users";
import { lastActive, stageOf, summarizeUsers } from "./owner-users";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000).toISOString();

const user = (over: Partial<AppUser> = {}): AppUser => ({
  id: "u",
  email: "a@x.co",
  name: null,
  signedUpAt: daysAgo(30),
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
  ...over,
});

describe("summarizeUsers", () => {
  const users = [
    user({ signedUpAt: daysAgo(1), lastSignInAt: daysAgo(1) }),
    user({ onboardedAt: daysAgo(20), gmail: "b@gmail.com", gmailStatus: "revoked" }),
    user({
      onboardedAt: daysAgo(20),
      gmail: "c@gmail.com",
      gmailStatus: "active",
      emailsSent: 2,
      emailsCancelled: 1,
      mistakesCaught: 3,
      checksRun: 4,
      lastSentAt: daysAgo(3),
    }),
    user({
      onboardedAt: daysAgo(20),
      gmail: "d@gmail.com",
      gmailStatus: "active",
      emailsSent: 6,
      safeSends: 2,
      checksRun: 6,
    }),
  ];
  const s = summarizeUsers(users, NOW);

  it("counts the funnel: each step out of everyone who signed up", () => {
    expect(s.funnel.map((f) => [f.key, f.count])).toEqual([
      ["signed_up", 4],
      ["onboarded", 3],
      ["gmail", 2], // revoked Gmail doesn't count as connected
      ["sent", 2],
      ["safe_send", 1],
      ["repeat", 1],
    ]);
    expect(s.funnel[2]!.share).toBe(0.5);
  });

  it("counts new and active people this week, and the totals", () => {
    expect(s.total).toBe(4);
    expect(s.newThisWeek).toBe(1);
    expect(s.activeThisWeek).toBe(2);
    expect(s.totals).toEqual({ sent: 8, safeSends: 2, cancelled: 1, caught: 3, checks: 10 });
  });

  it("copes with nobody", () => {
    expect(summarizeUsers([], NOW).funnel[0]!.share).toBe(0);
  });
});

describe("per person", () => {
  it("shows the furthest stage reached", () => {
    expect(stageOf(user())).toBe("Signed up");
    expect(stageOf(user({ onboardedAt: daysAgo(1) }))).toBe("Onboarded");
    expect(stageOf(user({ gmail: "x@gmail.com", gmailStatus: "revoked" }))).toBe("Gmail needs reconnecting");
    expect(stageOf(user({ gmail: "x@gmail.com", gmailStatus: "active" }))).toBe("Gmail connected");
    expect(stageOf(user({ emailsSent: 1 }))).toBe("Sending");
    expect(stageOf(user({ emailsSent: 1, safeSends: 1 }))).toBe("Used Safe Send");
  });

  it("is active as of the later of signing in and sending", () => {
    expect(lastActive(user({ lastSignInAt: daysAgo(5), lastSentAt: daysAgo(2) }))).toBe(daysAgo(2));
    expect(lastActive(user())).toBeNull();
  });
});
