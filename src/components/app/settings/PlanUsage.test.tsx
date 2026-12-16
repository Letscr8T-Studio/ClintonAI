import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { a11yViolations } from "@/test/a11y";
import { PlanUsage } from "./PlanUsage";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const now = new Date("2026-12-14T10:00:00Z");

describe("PlanUsage", () => {
  it("shows Free counts against their limits, and when they reset", async () => {
    const { container } = render(
      <PlanUsage
        plan="free"
        now={now}
        items={[
          { kind: "safe_send", used: 3, limit: 3 },
          { kind: "check", used: 5, limit: 20 },
          { kind: "rewrite", used: 0, limit: 10 },
        ]}
      />,
    );
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("3 of 3")).toBeInTheDocument();
    expect(screen.getByText("5 of 20")).toBeInTheDocument();
    expect(screen.getByText("Resets on 1 January")).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("shows paid plans as unlimited", () => {
    render(<PlanUsage plan="pro" now={now} items={[{ kind: "rewrite", used: 40, limit: 1000 }]} />);
    expect(screen.getByText("40 · unlimited")).toBeInTheDocument();
    expect(screen.queryByText(/of 1000/)).not.toBeInTheDocument();
  });
});

describe("PlanUsage with billing", () => {
  const items = [{ kind: "rewrite" as const, used: 1, limit: 10 }];
  const base = { renewsOn: null, endsOn: null, pastDue: false, passUntil: null, passNote: null };

  it("says when Pro renews, and thanks people back from checkout", () => {
    render(
      <PlanUsage
        plan="pro"
        now={now}
        items={items}
        billing
        returned="success"
        status={{ ...base, plan: "pro", source: "paid", renewsOn: "2027-01-14T00:00:00Z" }}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("You're on Pro");
    expect(screen.getByText("Renews on 14 January 2027")).toBeInTheDocument();
  });

  it("shows a founder's pass and its end", () => {
    render(
      <PlanUsage
        plan="pro"
        now={now}
        items={items}
        status={{
          ...base,
          plan: "pro",
          source: "pass",
          passUntil: "2027-03-01T00:00:00Z",
          passNote: "Beta tester",
        }}
      />,
    );
    expect(
      screen.getByText("Given to you by Clinton AI (Beta tester). Until 1 March 2027."),
    ).toBeInTheDocument();
  });

  it("offers Upgrade only when payments are on", () => {
    const status = { ...base, plan: "free" as const, source: "free" as const };
    const { rerender } = render(<PlanUsage plan="free" now={now} items={items} status={status} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    rerender(<PlanUsage plan="free" now={now} items={items} status={status} billing />);
    expect(screen.getByRole("button", { name: /Upgrade to Pro/ })).toBeInTheDocument();
  });
});
