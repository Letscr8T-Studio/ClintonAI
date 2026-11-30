import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { brandCopy } from "@/content/app/brand";
import { a11yViolations } from "@/test/a11y";
import { BrandSetting } from "./BrandSetting";

const actions = vi.hoisted(() => ({ saveBrand: vi.fn() }));
vi.mock("@/app/(app)/settings/actions", () => actions);

beforeEach(() => actions.saveBrand.mockReset().mockResolvedValue({ ok: true }));

const props = { initial: null, senderName: "Ada Obi", senderEmail: "ada@acme.com" };

describe("BrandSetting", () => {
  it("previews the brand live and saves it, accessibly", async () => {
    const { container } = render(<BrandSetting {...props} />);
    await userEvent.type(screen.getByLabelText(brandCopy.fields.name.label), "Acme Studio");
    await userEvent.type(screen.getByLabelText(brandCopy.fields.website.label), "acme.com");
    await userEvent.click(screen.getByRole("button", { name: "Teal" }));

    expect(screen.getByText("Acme Studio")).toBeInTheDocument(); // in the preview
    expect(screen.getByText("acme.com", { selector: "a" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Teal" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByRole("button", { name: brandCopy.save }));
    expect(actions.saveBrand).toHaveBeenCalledWith({
      name: "Acme Studio",
      tagline: "",
      website: "acme.com",
      color: "#0F766E",
    });
    expect(await screen.findByText(brandCopy.saved)).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("warns about colours too light to read", async () => {
    render(<BrandSetting {...props} />);
    await userEvent.type(screen.getByLabelText(brandCopy.color.hex), "#FFE3A3");
    expect(screen.getByRole("alert")).toHaveTextContent(brandCopy.color.tooLight);
  });

  it("shows the save error and keeps the edits", async () => {
    actions.saveBrand.mockResolvedValue({ ok: false, error: "Enter a web address like acme.com." });
    render(<BrandSetting {...props} />);
    await userEvent.type(screen.getByLabelText(brandCopy.fields.website.label), "nope");
    await userEvent.click(screen.getByRole("button", { name: brandCopy.save }));
    expect(await screen.findByText("Enter a web address like acme.com.")).toBeInTheDocument();
    expect(screen.getByLabelText(brandCopy.fields.website.label)).toHaveValue("nope");
  });
});
