import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DRAFT_HANDOFF_KEY } from "@/components/app/compose/useSendEmail";
import { failureReasons, outboxCopy as copy } from "@/content/app/outbox";
import { a11yViolations } from "@/test/a11y";
import { outboxDefaults } from "@/test/fixtures";
import type { OutboxEmail } from "@/types/emails";
import { OutboxView } from "./OutboxView";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const email = (over: Partial<OutboxEmail>): OutboxEmail => ({
  id: "f1",
  safeSend: false,
  subject: "Invoice",
  to: ["kemi@client.co"],
  cc: [],
  ...outboxDefaults,
  status: "failed",
  sendAt: "2026-12-08T10:00:00Z",
  sentAt: null,
  failureReason: failureReasons.noAccount,
  createdAt: "2026-12-08T09:55:00Z",
  textKept: true,
  ...over,
});
const failedList = () => within(screen.getByRole("region", { name: copy.couldntSendTitle }));

function mockFetch(body: unknown = { ok: true }) {
  const fn = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body)));
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
});

describe("Outbox: emails that couldn't be sent", () => {
  it("get their own section, apart from cancelled ones, with Try again, Edit and Discard; accessible", async () => {
    const { container } = render(
      <OutboxView emails={[email({}), email({ id: "c1", subject: "Lunch", status: "cancelled" })]} />,
    );
    const list = failedList();
    expect(list.getByText("Invoice")).toBeInTheDocument();
    expect(list.queryByText("Lunch")).toBeNull();
    expect(screen.getByRole("region", { name: copy.cancelledTitle })).toHaveTextContent("Lunch");
    for (const name of [copy.retry, copy.edit, copy.discard])
      expect(list.getByRole("button", { name })).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("tries again", async () => {
    const fetchMock = mockFetch({ ok: true, outcome: "sent" });
    render(<OutboxView emails={[email({})]} />);
    await userEvent.click(failedList().getByRole("button", { name: copy.retry }));
    expect(fetchMock).toHaveBeenCalledWith("/api/emails/f1/retry", expect.anything());
    expect(router.refresh).toHaveBeenCalled();
  });

  it("takes it back into Compose to edit", async () => {
    const draft = {
      to: ["kemi@client.co"],
      cc: [],
      bcc: [],
      subject: "Invoice",
      body: "Hi",
      attachments: [],
    };
    mockFetch({ ok: true, draft });
    render(<OutboxView emails={[email({})]} />);
    await userEvent.click(failedList().getByRole("button", { name: copy.edit }));
    expect(JSON.parse(window.sessionStorage.getItem(DRAFT_HANDOFF_KEY)!)).toEqual(draft);
    expect(router.push).toHaveBeenCalledWith("/compose");
  });

  it("offers Connect Gmail instead of Try again when Gmail isn't connected", () => {
    render(<OutboxView emails={[email({})]} gmailConnected={false} />);
    const list = failedList();
    expect(list.getByRole("button", { name: /Connect Gmail/ })).toBeInTheDocument();
    expect(list.queryByRole("button", { name: copy.retry })).toBeNull();
    expect(document.querySelector('input[name="return"]')).toHaveValue("/outbox");
  });

  it("explains why it can't be retried: files removed, or text deleted after 7 days", () => {
    render(
      <OutboxView
        emails={[
          email({ id: "a", attachments: ["deck.pdf"] }),
          email({ id: "b", subject: "Old", textKept: false }),
        ]}
      />,
    );
    expect(screen.getByText(copy.filesGone)).toBeInTheDocument();
    expect(screen.getByText(copy.textGone)).toBeInTheDocument();
    expect(failedList().queryByRole("button", { name: copy.retry })).toBeNull();
    expect(failedList().getAllByRole("button", { name: copy.edit })).toHaveLength(1);
  });
});
