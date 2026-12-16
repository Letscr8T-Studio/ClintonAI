import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { nudges } from "@/lib/owner-stages";
import { a11yViolations } from "@/test/a11y";
import { makeAppUser } from "@/test/owner-fixtures";
import type { RecentEvent } from "@/types/owner-users";
import { NudgeList } from "./NudgeList";
import { RecentFeed } from "./RecentFeed";

const NOW = Date.parse("2026-12-16T12:00:00Z");

describe("Overview cards", () => {
  it("lists people to nudge with why, and a way to email them", async () => {
    const stuck = makeAppUser({
      id: "u9",
      name: "Golu",
      email: "golu@x.co",
      signedUpAt: "2026-12-14T10:00:00Z",
      onboardedAt: "2026-12-14T10:05:00Z",
    });
    const { container } = render(
      <main>
        <NudgeList items={nudges([stuck], NOW)} now={NOW} />
      </main>,
    );
    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Never connected Gmail")).toBeInTheDocument();
    expect(within(item).getByRole("link", { name: /Golu/ })).toHaveAttribute("href", "/owner/users/u9");
    expect(within(item).getByRole("link", { name: /Email/ })).toHaveAttribute("href", "mailto:golu@x.co");
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("says so when nobody is stuck", () => {
    render(<NudgeList items={[]} now={NOW} />);
    expect(screen.getByText("Nobody is stuck right now.")).toBeInTheDocument();
  });

  it("shows what just happened, without recipients or subjects", async () => {
    const events: RecentEvent[] = [
      {
        at: "2026-12-16T11:00:00Z",
        userId: "u1",
        email: "ada@x.co",
        name: "Ada",
        kind: "sent",
        safeSend: true,
        via: "extension",
      },
      {
        at: "2026-12-16T10:00:00Z",
        userId: "u2",
        email: "ben@x.co",
        name: null,
        kind: "signed_up",
        safeSend: null,
        via: null,
      },
    ];
    const { container } = render(
      <main>
        <RecentFeed events={events} now={NOW} />
      </main>,
    );
    expect(screen.getByText("sent an email")).toBeInTheDocument();
    expect(screen.getByText("Safe Send · from Gmail")).toBeInTheDocument();
    expect(screen.getByText("signed up")).toBeInTheDocument();
    expect(screen.getByText("ben")).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });
});
