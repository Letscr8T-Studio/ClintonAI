import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { extensionCopy } from "@/content/app/extension";
import { a11yViolations } from "@/test/a11y";
import { ExtensionCard } from "./ExtensionCard";
import { SetupSteps } from "./home/SetupSteps";

describe("ExtensionCard", () => {
  it("links to the Clinton AI store page in a new tab, and says so; accessible", async () => {
    const { container } = render(<ExtensionCard />);
    const link = screen.getByRole("link", { name: new RegExp(extensionCopy.button) });
    expect(link).toHaveAttribute(
      "href",
      "https://chromewebstore.google.com/detail/clinton-ai/gpdaecjkgpoinopkgmccemlpenkaihni",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAccessibleName(expect.stringContaining("new tab"));
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("sits at the end of Home's getting started, as optional and not counted", () => {
    render(<SetupSteps gmailConnected={false} hasSent={false} triedSafeSend={false} />);
    expect(screen.getByText(extensionCopy.homeLabel)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: new RegExp(extensionCopy.button) })).toBeInTheDocument();
    expect(screen.getByText("0 of 3 steps done")).toBeInTheDocument();
  });
});
