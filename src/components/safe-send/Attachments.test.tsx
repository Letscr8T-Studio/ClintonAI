import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { viewCopy } from "@/content/app/safe-send";
import { a11yViolations } from "@/test/a11y";
import type { SafeSendViewModel } from "@/types/safe-send";
import { RecipientView } from "./RecipientView";

const open = vi.hoisted(() => vi.fn());
vi.mock("@/lib/safe-send-file", () => ({ openSealedFile: open }));

const view: SafeSendViewModel = {
  kind: "readable",
  senderName: "Ada Obi",
  senderEmail: "ada@gmail.com",
  brand: null,
  recipientEmail: "kemi@client.co",
  subject: "Offer",
  sentAt: null,
  expiresAt: "2026-11-01T10:00:00Z",
  body: "See attached.",
  signature: null,
  files: [{ name: "offer.pdf", type: "application/pdf", size: 2_400_000 }],
};
const fetchMock = vi.fn();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  fetchMock.mockReset();
  open.mockReset().mockResolvedValue(new ArrayBuffer(3));
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

describe("Safe Send attachments", () => {
  it("lists the files with their sizes, accessibly", async () => {
    const { container } = render(<RecipientView view={view} token="tok" />);
    expect(screen.getByRole("heading", { name: viewCopy.files.title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: viewCopy.files.download("offer.pdf") })).toHaveTextContent(
      "2.3 MB",
    );
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("decrypts the file in the browser and saves it under its name", async () => {
    const ticket = {
      ok: true,
      url: "https://storage/signed",
      key: "k",
      name: "offer.pdf",
      type: "application/pdf",
    };
    fetchMock.mockResolvedValueOnce(json(ticket)).mockResolvedValueOnce(new Response("sealed"));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<RecipientView view={view} token="tok" />);
    fireEvent.click(screen.getByRole("button", { name: viewCopy.files.download("offer.pdf") }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ token: "tok", index: 0 });
    expect(fetchMock.mock.calls[1]![0]).toBe("https://storage/signed");
    expect(open).toHaveBeenCalledWith(expect.any(ArrayBuffer), "k");
  });

  it("says so when the message was withdrawn in the meantime", async () => {
    fetchMock.mockResolvedValueOnce(json({ ok: false, error: viewCopy.files.unavailable }, 404));
    render(<RecipientView view={view} token="tok" />);
    fireEvent.click(screen.getByRole("button", { name: viewCopy.files.download("offer.pdf") }));
    expect(await screen.findByRole("alert")).toHaveTextContent(viewCopy.files.unavailable);
    expect(open).not.toHaveBeenCalled();
  });

  it("shows no files on previews (no link token)", () => {
    render(<RecipientView view={view} />);
    expect(screen.queryByRole("heading", { name: viewCopy.files.title })).not.toBeInTheDocument();
  });
});
