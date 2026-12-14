import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { a11yViolations } from "@/test/a11y";
import { PlanUsage } from "./PlanUsage";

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
