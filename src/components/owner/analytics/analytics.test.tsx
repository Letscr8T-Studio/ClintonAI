import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildAnalytics } from "@/lib/owner-analytics";
import { a11yViolations } from "@/test/a11y";
import { makeAppUser as user } from "@/test/owner-fixtures";
import { Adoption } from "./Adoption";
import { Retention } from "./Retention";
import { StepFunnel } from "./StepFunnel";

const NOW = Date.parse("2026-12-16T12:00:00Z");
const users = [
  user({
    id: "a",
    gmail: "a@g.co",
    gmailConnectedAt: "2026-12-01T10:00:00Z",
    emailsSent: 2,
    firstSentAt: "2026-12-01T12:00:00Z",
    safeSends: 1,
  }),
  user({ id: "b" }),
];

describe("Analytics", () => {
  it("shows where people drop off, what senders use and who comes back, accessibly", async () => {
    const a = buildAnalytics([], users, 7, NOW);
    const { container } = render(
      <main>
        <StepFunnel a={a} />
        <Adoption rows={a.adoption} extensionShare={a.extensionShare} />
        <Retention
          cohorts={[
            { week: "2026-12-14", size: 2, weeks: [50] },
            { week: "2026-12-07", size: 0, weeks: [0, 0] },
          ]}
        />
      </main>,
    );
    expect(screen.getByText("Connected Gmail")).toBeInTheDocument();
    expect(screen.getAllByText("50% of the step before").length).toBeGreaterThan(0);
    expect(screen.getByText("Used Safe Send")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "50%" })).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("says so before anyone has sent", () => {
    const a = buildAnalytics([], [user()], 7, NOW);
    render(<Adoption rows={a.adoption} extensionShare={0} />);
    expect(screen.getByText("Nobody has sent an email yet.")).toBeInTheDocument();
  });
});
