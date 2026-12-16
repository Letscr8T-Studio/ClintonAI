import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { summarizeUsers } from "@/lib/owner-users";
import { a11yViolations } from "@/test/a11y";
import type { AppUser } from "@/types/owner-users";
import { UsersSummary } from "./UsersSummary";
import { UsersTable } from "./UsersTable";
import { appUserExtras } from "@/test/owner-fixtures";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => vi.unstubAllGlobals());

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
  plan: "free",
  planUntil: null,
  planNote: null,
  ...appUserExtras,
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
    expect(within(row).getByText("Sent 1–4")).toBeInTheDocument();
    expect(within(row).getByText("Trying it out")).toBeInTheDocument();
    expect(within(row).getByText("Web")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: /Ada Obi/ })).toHaveAttribute("href", "/owner/users/u1");
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("shows a pass and when it ends, and a lapsed pass as ended", () => {
    const pro = { ...ada, plan: "pro", planUntil: "2027-01-14T00:00:00Z", planNote: "Team member" };
    const lapsed = { ...ada, id: "u2", name: "Ben", plan: "pro", planUntil: "2026-11-01T00:00:00Z" };
    render(<UsersTable users={[pro, lapsed]} now={NOW} />);
    const row = screen.getByRole("row", { name: /Ada Obi/ });
    expect(within(row).getByText("Pro")).toBeInTheDocument();
    expect(within(row).getByText(/until 14 Jan 2027/)).toBeInTheDocument();
    expect(within(row).getByText("Team member")).toBeInTheDocument();
    expect(within(screen.getByRole("row", { name: /Ben/ })).getByText(/pass ended/)).toBeInTheDocument();
  });

  it("gives someone Pro from the table, then refreshes the list", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal("fetch", fetchMock);
    render(<UsersTable users={[ada]} now={NOW} />);
    fireEvent.click(screen.getByRole("button", { name: "Change plan for ada@obi.studio" }));
    fireEvent.change(screen.getByLabelText("For"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Why (optional)"), { target: { value: "Partner" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body).toEqual({ userId: "u1", plan: "pro", days: 365, note: "Partner" });
  });

  it("says so when nobody has signed up yet", () => {
    render(<UsersTable users={[]} now={NOW} />);
    expect(screen.getByText("Nobody has signed up to the app yet.")).toBeInTheDocument();
  });
});
