import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { a11yViolations } from "@/test/a11y";
import type { PlanStatus } from "@/lib/plan-status";
import { BillingActions } from "./BillingActions";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const free: PlanStatus = {
  plan: "free",
  source: "free",
  renewsOn: null,
  endsOn: null,
  pastDue: false,
  passUntil: null,
  passNote: null,
};
const paid: PlanStatus = { ...free, plan: "pro", source: "paid", renewsOn: "2027-01-14T00:00:00Z" };
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  refresh.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const answer = (body: unknown) => fetchMock.mockResolvedValue(new Response(JSON.stringify(body)));

describe("BillingActions", () => {
  it("offers Upgrade on Free and shows the error if checkout can't start", async () => {
    answer({ ok: false, error: "Upgrading isn't available right now. Please try again later." });
    const { container } = render(<BillingActions status={free} />);
    expect(await a11yViolations(container)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: /Upgrade to Pro/ }));
    expect(fetchMock).toHaveBeenCalledWith("/api/billing/checkout", { method: "POST" });
    expect(await screen.findByRole("alert")).toHaveTextContent("isn't available");
  });

  it("offers Manage billing and Cancel on Pro, and cancels only after confirming", async () => {
    answer({ ok: true });
    render(<BillingActions status={paid} />);
    expect(screen.queryByRole("button", { name: /Upgrade/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage billing" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel Pro" }));
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Yes, cancel" }));
    expect(fetchMock).toHaveBeenCalledWith("/api/billing/cancel", { method: "POST" });
    expect(refresh).toHaveBeenCalled();
  });

  it("doesn't offer Cancel once Pro is already ending, or Upgrade with a pass that never ends", () => {
    const { rerender } = render(
      <BillingActions status={{ ...paid, renewsOn: null, endsOn: "2027-01-14T00:00:00Z" }} />,
    );
    expect(screen.queryByRole("button", { name: "Cancel Pro" })).not.toBeInTheDocument();
    rerender(<BillingActions status={{ ...free, plan: "pro", source: "pass" }} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
