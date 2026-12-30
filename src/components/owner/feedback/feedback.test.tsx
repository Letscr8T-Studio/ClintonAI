import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { a11yViolations } from "@/test/a11y";
import { FeedbackList } from "./FeedbackList";

const NOW = Date.parse("2026-12-16T12:00:00Z");

describe("FeedbackList", () => {
  it("shows each message with who sent it, from where, and a reply link", async () => {
    const { container } = render(
      <main>
        <FeedbackList
          now={NOW}
          items={[
            {
              id: "f1",
              at: "2026-12-16T11:00:00Z",
              userId: "u1",
              email: "ada@x.co",
              name: "Ada",
              message: "The pill vanished",
              page: null,
              via: "extension",
            },
          ]}
        />
      </main>,
    );
    expect(screen.getByText("The pill vanished")).toBeInTheDocument();
    expect(screen.getByText(/from the Chrome extension/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Reply/ })).toHaveAttribute("href", "mailto:ada@x.co");
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("says so when there is none", () => {
    render(<FeedbackList now={NOW} items={[]} />);
    expect(screen.getByText(/No feedback yet/)).toBeInTheDocument();
  });
});
