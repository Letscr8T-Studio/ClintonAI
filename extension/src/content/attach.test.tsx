import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachCopy } from "@/content/app/compose-options";
import { composeBarCopy as copy } from "@/content/extension";
import { extensionSendCopy as send } from "@/content/extension-send";
import { a11yViolations } from "@/test/a11y";
import type { AccountState } from "../account";
import { findComposeWindows } from "../gmail/compose";
import newCompose from "../gmail/fixtures/compose-new.html?raw";
import type { ExtensionApi } from "./api";
import { ComposeBar } from "./ComposeBar";

const ready: AccountState = {
  kind: "ready",
  me: {
    ok: true,
    email: "ada@example.com",
    name: "Ada",
    gmail: { email: "ada@gmail.com", status: "active" },
    defaultDelaySeconds: 300,
  },
};
const PATH = "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222";

function setup(upload: ExtensionApi["upload"]) {
  const page = document.createElement("div");
  page.innerHTML = newCompose;
  document.body.append(page);
  const [compose] = findComposeWindows(page);
  const api = {
    loadAccount: async () => ready,
    requestCheck: vi.fn<ExtensionApi["requestCheck"]>(async () => ({
      kind: "ok",
      findings: [],
      modelUsed: true,
      checkId: null,
    })),
    queue: vi.fn<ExtensionApi["queue"]>(async () => ({
      kind: "ok",
      id: "e1",
      sendAt: new Date().toISOString(),
    })),
    takeBack: vi.fn(async () => true),
    upload: vi.fn(upload),
    removeUpload: vi.fn(async () => true),
  };
  const view = render(<ComposeBar compose={compose!} api={api} open={vi.fn()} onSent={vi.fn()} />);
  return { api, ...view };
}
const pdf = () => new File(["%PDF!"], "offer.pdf", { type: "application/pdf" });
const openPanel = async () =>
  userEvent.click(await screen.findByRole("button", { name: copy.allGoodLabel }, { timeout: 4000 }));

afterEach(() => {
  document.body.innerHTML = "";
});

describe("compose bar: Attach with Clinton AI", () => {
  it("uploads picked files and sends them with the email, Safe Send included", async () => {
    const { api, container } = setup(async (f) => ({
      kind: "ok",
      ref: { path: PATH, name: f.name, size: f.size, type: f.type },
    }));
    await openPanel();
    await userEvent.upload(screen.getByLabelText(attachCopy.label), pdf());
    expect(await screen.findByText("5 B")).toBeInTheDocument();
    expect(api.upload.mock.calls[0]![0]).toMatchObject({ name: "offer.pdf", size: 5, data: btoa("%PDF!") });
    expect(await a11yViolations(container)).toEqual([]);

    await userEvent.click(screen.getByRole("switch", { name: /Safe Send/ }));
    await userEvent.click(screen.getByRole("button", { name: send.button }));
    await waitFor(() => expect(api.queue).toHaveBeenCalled());
    expect(api.queue.mock.calls[0]![0]).toMatchObject({
      safeSend: true,
      attachments: [{ path: PATH, name: "offer.pdf", size: 5, type: "application/pdf" }],
    });
  });

  it("won't send while a file failed, and deletes a file taken off", async () => {
    const { api } = setup(async () => ({ kind: "error" }));
    await openPanel();
    await userEvent.upload(screen.getByLabelText(attachCopy.label), pdf());
    expect(await screen.findByText(attachCopy.failed)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: send.button }));
    expect(screen.getByRole("alert")).toHaveTextContent(send.uploadFailed);
    expect(api.queue).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: attachCopy.remove("offer.pdf") }));
    expect(screen.queryByText("offer.pdf")).toBeNull();
  });
});
