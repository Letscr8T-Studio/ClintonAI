import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { settingsCopy } from "@/content/app/settings";
import { a11yViolations } from "@/test/a11y";
import { SignatureSetting } from "./SignatureSetting";

const actions = vi.hoisted(() => ({ saveSignature: vi.fn() }));
vi.mock("@/app/(app)/settings/actions", () => actions);
const copy = settingsCopy.signature;

beforeEach(() => actions.saveSignature.mockReset().mockResolvedValue({ ok: true }));

describe("SignatureSetting", () => {
  it("saves the signature, tidied, and is accessible", async () => {
    const { container } = render(<SignatureSetting initial="" />);
    const save = screen.getByRole("button", { name: copy.save });
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByLabelText(copy.label), "Ada Obi  {enter}Founder{enter}");
    await userEvent.click(save);
    expect(actions.saveSignature).toHaveBeenCalledWith("Ada Obi  \nFounder\n");
    expect(await screen.findByText(copy.saved)).toBeInTheDocument();
    expect(screen.getByLabelText(copy.label)).toHaveValue("Ada Obi\nFounder");
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("says so when the signature is cleared", async () => {
    render(<SignatureSetting initial="Ada" />);
    await userEvent.clear(screen.getByLabelText(copy.label));
    await userEvent.click(screen.getByRole("button", { name: copy.save }));
    expect(await screen.findByText(copy.cleared)).toBeInTheDocument();
  });

  it("shows why a save failed", async () => {
    actions.saveSignature.mockResolvedValue({ ok: false, error: "Keep it to 12 lines or fewer." });
    render(<SignatureSetting initial="" />);
    await userEvent.type(screen.getByLabelText(copy.label), "x");
    await userEvent.click(screen.getByRole("button", { name: copy.save }));
    expect(await screen.findByText("Keep it to 12 lines or fewer.")).toBeInTheDocument();
  });
});
