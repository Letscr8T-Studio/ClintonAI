import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { feedbackCopy } from "@/content/app/feedback";
import { a11yViolations } from "@/test/a11y";
import { FeedbackForm } from "./FeedbackForm";
import { UpgradeLink } from "./UpgradeLink";

afterEach(() => vi.unstubAllGlobals());

describe("FeedbackForm", () => {
  it("sends the words with where they came from, then thanks", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(
      <main>
        <FeedbackForm from="extension" page="/compose" />
      </main>,
    );
    expect(await a11yViolations(container)).toEqual([]);
    fireEvent.change(screen.getByLabelText(feedbackCopy.label), { target: { value: "Undo didn't work" } });
    fireEvent.click(screen.getByRole("button", { name: feedbackCopy.send }));
    expect(await screen.findByRole("status")).toHaveTextContent("Thank you");
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body).toEqual({ message: "Undo didn't work", from: "extension", page: "/compose" });
  });

  it("asks for words first, and shows the server's error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ ok: false, error: feedbackCopy.errors.rateLimited }))),
    );
    render(<FeedbackForm from="web" page={null} />);
    fireEvent.click(screen.getByRole("button", { name: feedbackCopy.send }));
    expect(screen.getByRole("alert")).toHaveTextContent(feedbackCopy.errors.empty);
    fireEvent.change(screen.getByLabelText(feedbackCopy.label), { target: { value: "Hi" } });
    fireEvent.click(screen.getByRole("button", { name: feedbackCopy.send }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("a lot of feedback"));
  });
});

describe("UpgradeLink", () => {
  it("opens Settings → Your plan", () => {
    render(<UpgradeLink />);
    expect(screen.getByRole("link", { name: /Upgrade to Pro/ })).toHaveAttribute("href", "/settings#plan");
  });
});
