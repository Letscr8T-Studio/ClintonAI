import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildAppOverview } from "@/lib/owner-app";
import { a11yViolations } from "@/test/a11y";
import { ActivityChartCard } from "./ActivityChartCard";
import { AppHero } from "./AppHero";
import { AppKpis } from "./AppKpis";
import { appUserExtras } from "@/test/owner-fixtures";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const o = buildAppOverview(
  [
    {
      id: "u1",
      email: "ada@obi.studio",
      name: "Ada",
      signedUpAt: "2026-12-01T09:00:00Z",
      lastSignInAt: "2026-12-01T09:00:00Z",
      onboardedAt: null,
      gmail: "ada@gmail.com",
      gmailStatus: "active",
      emailsSent: 2,
      emailsCancelled: 1,
      safeSends: 1,
      withdrawn: 0,
      checksRun: 3,
      mistakesCaught: 1,
      firstSentAt: null,
      lastSentAt: null,
      hasBrand: false,
      hasSignature: false,
      plan: "free",
      planUntil: null,
      planNote: null,
      ...appUserExtras,
      ...appUserExtras,
    },
  ],
  [{ day: "2026-12-01", sent: 2, safeSends: 1 }],
  {
    safeSendPeople: 2,
    safeSendOpened: 1,
    checksRun: 3,
    checksFlagging: 1,
    findingsFlagged: 1,
    findingsFixed: 1,
    findingsDismissed: 0,
  },
  7,
  NOW,
);

describe("Overview: the app", () => {
  it("shows users, the key numbers and daily activity, accessibly", async () => {
    const { container } = render(
      <main>
        <AppHero o={o} />
        <AppKpis o={o} />
        <ActivityChartCard title="Emails sent" unit="emails" s={o.emailsSent} range={7} />
      </main>,
    );
    expect(screen.getByText("people have signed up to the app")).toBeInTheDocument();
    expect(screen.getByText("+1 today")).toBeInTheDocument();
    expect(screen.getByText("Gmail connected")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument(); // Safe Send opened
    expect(screen.getByText("1 of 2 people opened their link")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Emails sent" })).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });
});
