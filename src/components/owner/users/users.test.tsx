import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { summarizeUsers } from "@/lib/owner-users";
import { a11yViolations } from "@/test/a11y";
import type { AppUser } from "@/types/owner-users";
import { UsersSummary } from "./UsersSummary";
import { UsersTable } from "./UsersTable";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const ada: AppUser = {
  id: "u1",
  email: "ada@obi.studio",
  name: "Ada Obi",
  signedUpAt: "2026-11-30T12:00:00Z",
  lastSignInAt: "2026-12-01T10:00:00Z",
  onboardedAt: "2026-11-30T12:05:00Z",
  gmail: "ada@gmail.com",
  gmailStatus: "active",
  emailsSent: 3,
  emailsCancelled: 1,
  safeSends: 1,
  withdrawn: 0,
  checksRun: 4,
  mistakesCaught: 2,
  firstSentAt: "2026-11-30T13:00:00Z",
  lastSentAt: "2026-12-01T09:00:00Z",
  hasBrand: true,
  hasSignature: true,
};

describe("Users page", () => {
  it("shows the numbers, the funnel and each person, accessibly", async () => {
    const { container } = render(
      <main>
        <UsersSummary s={summarizeUsers([ada], NOW)} />
        <UsersTable users={[ada]} now={NOW} />
      </main>,
    );
    expect(screen.getByText("People signed up")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "How far people get" })).toBeInTheDocument();
    const row = screen.getByRole("row", { name: /Ada Obi/ });
    expect(within(row).getByText("Used Safe Send")).toBeInTheDocument();
    expect(within(row).getByText("ada@gmail.com")).toBeInTheDocument();
    expect(within(row).getByText("Signature · Branded page")).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("says so when nobody has signed up yet", () => {
    render(<UsersTable users={[]} now={NOW} />);
    expect(screen.getByText("Nobody has signed up to the app yet.")).toBeInTheDocument();
  });
});
