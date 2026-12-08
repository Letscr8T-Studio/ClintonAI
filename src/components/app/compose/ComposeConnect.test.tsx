import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { composeCopy } from "@/content/app/compose";
import { gmailCopy } from "@/content/app/gmail";
import { emailActionErrors } from "@/content/app/outbox";
import { ComposeWorkspace } from "./ComposeWorkspace";
import { DRAFT_HANDOFF_KEY } from "./useSendEmail";

/** Nothing to flag, but queueing says Gmail isn't connected (it was disconnected meanwhile). */
function mockNoGmail() {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (url) =>
      url === "/api/emails"
        ? new Response(JSON.stringify({ ok: false, error: emailActionErrors.noAccount }), { status: 409 })
        : new Response(JSON.stringify({ ok: true, findings: [], modelUsed: true })),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
});

describe("Compose without Gmail connected", () => {
  it("offers Connect Gmail right there, comes back to Compose, and keeps the email", async () => {
    mockNoGmail();
    render(<ComposeWorkspace fromEmail="ada@example.com" defaultDelaySeconds={300} signature="Ada" />);
    await userEvent.type(screen.getByLabelText(composeCopy.to), "kemi@client.co");
    await userEvent.type(screen.getByLabelText(composeCopy.subject), "Deck");
    await userEvent.type(screen.getByLabelText(composeCopy.body), "Hi Kemi");
    await userEvent.click(screen.getByRole("button", { name: composeCopy.submit }));

    expect(await screen.findByText(emailActionErrors.noAccount)).toBeInTheDocument();
    const connect = screen.getByRole("button", { name: new RegExp(gmailCopy.connectButton) });
    const form = connect.closest("form")!;
    expect(form).toHaveAttribute("action", "/api/google/connect");
    expect(form.querySelector('input[name="return"]')).toHaveValue("/compose");

    fireEvent.submit(form);
    expect(JSON.parse(window.sessionStorage.getItem(DRAFT_HANDOFF_KEY)!)).toMatchObject({
      to: ["kemi@client.co"],
      subject: "Deck",
      body: "Hi Kemi\n\nAda", // with the signature, so it comes back switched on
    });
  });
});
