import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { a11yViolations } from "@/test/a11y";
import { makeAppUser } from "@/test/owner-fixtures";
import { PersonHeader } from "./PersonHeader";
import { PersonNumbers } from "./PersonNumbers";
import { Timeline } from "./Timeline";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const NOW = Date.parse("2026-12-16T12:00:00Z");
const khalid = makeAppUser({
  name: "Khalid",
  email: "khalid@x.co",
  signedUpAt: "2026-12-16T04:00:00Z",
  gmail: "khalid@gmail.com",
  gmailStatus: "active",
  gmailConnectedAt: "2026-12-16T04:10:00Z",
  usage: { safe_send: 3, check: 4, rewrite: 0 },
});

describe("Person page", () => {
  it("shows their stage, journey, next step and numbers, accessibly", async () => {
    const { container } = render(
      <main>
        <PersonHeader user={khalid} now={NOW} />
        <Timeline user={khalid} now={NOW} />
        <PersonNumbers user={khalid} now={NOW} />
      </main>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Khalid" })).toBeInTheDocument();
    expect(screen.getByText("Gmail connected · not sent")).toBeInTheDocument();
    expect(screen.getByText("Connected Gmail")).toBeInTheDocument();
    expect(screen.getByText("Hasn't sent an email")).toBeInTheDocument();
    expect(screen.getByText("Hasn't finished the tour")).toBeInTheDocument();
    expect(screen.getByText("3 of 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Email them/ })).toHaveAttribute("href", "mailto:khalid@x.co");
    expect(await a11yViolations(container)).toEqual([]);
  });
});
