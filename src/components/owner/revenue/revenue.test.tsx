import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { a11yViolations } from "@/test/a11y";
import { makeAppUser } from "@/test/owner-fixtures";
import { PeopleList } from "./PeopleList";

describe("PeopleList", () => {
  it("lists people with a note and an email link, accessibly", async () => {
    const { container } = render(
      <main>
        <PeopleList
          title="Upgrade leads"
          rows={[{ user: makeAppUser(), note: "At limit: Safe Send emails" }]}
          empty="None"
          email
        />
      </main>,
    );
    expect(screen.getByText("At limit: Safe Send emails")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Email/ })).toHaveAttribute("href", "mailto:ada@obi.studio");
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("shows the empty line when there's nobody", () => {
    render(<PeopleList title="Paying" rows={[]} empty="No paying customers yet." />);
    expect(screen.getByText("No paying customers yet.")).toBeInTheDocument();
  });
});
