import { describe, expect, it } from "vitest";
import { makeAppUser as user } from "@/test/owner-fixtures";
import { DAY_MS } from "@/lib/time";
import { isQuiet, lastActive, nudges, stageKey, stageOf, whereOf } from "./owner-stages";

const NOW = Date.parse("2026-12-16T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW - n * DAY_MS).toISOString();
const gmail = { gmail: "x@gmail.com", gmailStatus: "active" };

describe("stages", () => {
  it("names the furthest step reached, in words a founder can act on", () => {
    expect(stageKey(user())).toBe("signed_up");
    expect(stageKey(user({ onboardedAt: daysAgo(1) }))).toBe("toured");
    expect(stageKey(user({ gmail: "x@gmail.com", gmailStatus: "revoked" }))).toBe("reconnect");
    expect(stageKey(user(gmail))).toBe("connected");
    expect(stageKey(user({ ...gmail, emailsSent: 1 }))).toBe("trying");
    expect(stageKey(user({ ...gmail, emailsSent: 5 }))).toBe("regular");
    expect(stageOf(user({ onboardedAt: daysAgo(1) })).label).toBe("Tour done · no Gmail");
  });

  it("is active as of the latest sign-in, send, check or extension use", () => {
    expect(
      lastActive(user({ lastSignInAt: daysAgo(5), lastSentAt: daysAgo(2), extensionSeenAt: daysAgo(1) })),
    ).toBe(daysAgo(1));
    expect(lastActive(user())).toBeNull();
  });

  it("calls someone quiet once they've sent before and done nothing for 14 days", () => {
    expect(isQuiet(user({ emailsSent: 2, lastSentAt: daysAgo(20) }), NOW)).toBe(true);
    expect(isQuiet(user({ emailsSent: 2, lastSentAt: daysAgo(3) }), NOW)).toBe(false);
    expect(isQuiet(user({ lastSignInAt: daysAgo(30) }), NOW)).toBe(false);
  });

  it("tells extension users from web users", () => {
    expect(whereOf(user())).toBe("—");
    expect(whereOf(user({ emailsSent: 3 }))).toBe("Web");
    expect(whereOf(user({ emailsSent: 3, viaExtension: 3 }))).toBe("Gmail extension");
    expect(whereOf(user({ extensionSeenAt: daysAgo(1) }))).toBe("Gmail extension");
    expect(whereOf(user({ emailsSent: 3, viaExtension: 1 }))).toBe("Both");
  });
});

describe("nudges", () => {
  it("lists failing payments and broken Gmail first, then people stuck for a day", () => {
    const list = nudges(
      [
        user({ id: "new", signedUpAt: daysAgo(0.2) }),
        user({ id: "stuck", signedUpAt: daysAgo(3) }),
        user({ id: "ready", ...gmail, signedUpAt: daysAgo(4), gmailConnectedAt: daysAgo(2) }),
        user({ id: "broken", gmail: "x@gmail.com", gmailStatus: "revoked" }),
        user({ id: "paying", ...gmail, emailsSent: 9, lastSentAt: daysAgo(1), billingStatus: "past_due" }),
        user({ id: "happy", ...gmail, emailsSent: 9, lastSentAt: daysAgo(1) }),
      ],
      NOW,
    );
    expect(list.map((n) => n.user.id)).toEqual(["paying", "broken", "stuck", "ready"]);
    expect(list.map((n) => n.reason)).toEqual([
      "Payment failing",
      "Gmail disconnected",
      "Never connected Gmail",
      "Connected Gmail, hasn't sent",
    ]);
  });
});
