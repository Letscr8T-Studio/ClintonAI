import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { composeCopy, sentToastCopy } from "@/content/app/compose";
import { signatureCopy } from "@/content/app/compose-options";
import { a11yViolations } from "@/test/a11y";
import { ComposeWorkspace } from "./ComposeWorkspace";
import { DRAFT_HANDOFF_KEY } from "./useSendEmail";

const SIGNATURE = "Ada Obi\nFounder, Obi Studio";
const SENT = { ok: true, id: "00000000-0000-4000-8000-0000000000aa", sendAt: "2026-11-02T17:15:00Z" };

/** Nothing to flag, so the email goes straight to the Outbox. */
function mockApi() {
  const fetchMock = vi.fn<typeof fetch>(
    async (url) =>
      new Response(
        JSON.stringify(url === "/api/emails" ? SENT : { ok: true, findings: [], modelUsed: true }),
      ),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const bodyOf = (fetchMock: ReturnType<typeof mockApi>, url: string) =>
  JSON.parse(fetchMock.mock.calls.find(([u]) => u === url)![1]!.body as string).body as string;

async function writeAndSend() {
  await userEvent.type(screen.getByLabelText(composeCopy.to), "dami@x.co");
  await userEvent.type(screen.getByLabelText(composeCopy.body), "Hi Dami");
  await userEvent.click(screen.getByRole("button", { name: composeCopy.submit }));
  await screen.findByRole("region", { name: sentToastCopy.label });
}

const compose = (signature: string | null = SIGNATURE) =>
  render(<ComposeWorkspace fromEmail="ada@example.com" defaultDelaySeconds={300} signature={signature} />);

afterEach(() => {
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
});

describe("Compose signature", () => {
  it("shows the signature under the message, and is accessible", async () => {
    const { container } = compose();
    expect(screen.getByRole("switch", { name: signatureCopy.include })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByText(/Founder, Obi Studio/)).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("adds it when queueing, but keeps it out of the AI check", async () => {
    const fetchMock = mockApi();
    compose();
    await writeAndSend();
    expect(bodyOf(fetchMock, "/api/check")).toBe("Hi Dami");
    expect(bodyOf(fetchMock, "/api/emails")).toBe(`Hi Dami\n\n${SIGNATURE}`);
  });

  it("can be left off a single email", async () => {
    const fetchMock = mockApi();
    compose();
    await userEvent.click(screen.getByRole("switch", { name: signatureCopy.include }));
    await writeAndSend();
    expect(bodyOf(fetchMock, "/api/emails")).toBe("Hi Dami");
  });

  it("lifts it off an email coming back from the Outbox, so it isn't added twice", async () => {
    window.sessionStorage.setItem(
      DRAFT_HANDOFF_KEY,
      JSON.stringify({ to: ["dami@x.co"], subject: "Hi", body: `Hello\n\n${SIGNATURE}` }),
    );
    compose();
    expect(screen.getByLabelText(composeCopy.body)).toHaveValue("Hello");
    expect(screen.getByRole("switch", { name: signatureCopy.include })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("keeps it off for an email that went without it", () => {
    window.sessionStorage.setItem(DRAFT_HANDOFF_KEY, JSON.stringify({ to: ["dami@x.co"], body: "Hello" }));
    compose();
    expect(screen.getByRole("switch", { name: signatureCopy.include })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("points to Settings when there's no signature yet", () => {
    compose(null);
    expect(screen.queryByRole("switch", { name: signatureCopy.include })).toBeNull();
    expect(screen.getByRole("link", { name: signatureCopy.add })).toHaveAttribute(
      "href",
      "/settings#signature",
    );
  });
});
