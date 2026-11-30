import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { brandCopy } from "@/content/app/brand";
import { a11yViolations } from "@/test/a11y";
import { BrandSetting } from "./BrandSetting";

const actions = vi.hoisted(() => ({ saveBrand: vi.fn() }));
vi.mock("@/app/(app)/settings/actions", () => actions);
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  actions.saveBrand.mockReset().mockResolvedValue({ ok: true });
  router.push.mockReset();
});

const props = { initial: null, senderName: "Ada Obi", senderEmail: "ada@acme.com" };

describe("BrandSetting", () => {
  it("previews the brand live and saves it, accessibly", async () => {
    const { container } = render(<BrandSetting {...props} />);
    await userEvent.type(screen.getByLabelText(brandCopy.fields.name.label), "Acme Studio");
    await userEvent.type(screen.getByLabelText(brandCopy.fields.website.label), "acme.com");
    await userEvent.click(screen.getByRole("button", { name: "Teal" }));
    await userEvent.click(screen.getByRole("button", { name: "Gold" }));

    expect(screen.getByRole("button", { name: "Teal" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByRole("button", { name: brandCopy.save }));
    expect(actions.saveBrand).toHaveBeenCalledWith({
      name: "Acme Studio",
      tagline: "",
      website: "acme.com",
      primaryColor: "#0F766E",
      secondaryColor: "#D4A017",
    });
    expect(await screen.findByText(brandCopy.saved)).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("warns about colours too light to read", async () => {
    render(<BrandSetting {...props} />);
    await userEvent.type(screen.getByLabelText(brandCopy.primary.hex), "#FFE3A3");
    expect(screen.getByRole("alert")).toHaveTextContent(brandCopy.primary.tooLight);
  });

  it("shows the save error and keeps the edits", async () => {
    actions.saveBrand.mockResolvedValue({ ok: false, error: "Enter a web address like acme.com." });
    render(<BrandSetting {...props} />);
    await userEvent.type(screen.getByLabelText(brandCopy.fields.website.label), "nope");
    await userEvent.click(screen.getByRole("button", { name: brandCopy.save }));
    expect(await screen.findByText("Enter a web address like acme.com.")).toBeInTheDocument();
    expect(screen.getByLabelText(brandCopy.fields.website.label)).toHaveValue("nope");
  });

  it("saves what's on screen before opening the full preview, which shows the saved brand", async () => {
    render(<BrandSetting {...props} />);
    await userEvent.click(screen.getByRole("button", { name: "Navy" }));
    await userEvent.click(screen.getByRole("button", { name: new RegExp(brandCopy.preview.open) }));
    expect(actions.saveBrand).toHaveBeenCalledWith(expect.objectContaining({ primaryColor: "#1E3A8A" }));
    expect(router.push).toHaveBeenCalledWith("/settings/preview");
  });

  it("stays on Settings when that save fails", async () => {
    actions.saveBrand.mockResolvedValue({ ok: false, error: "Nope." });
    render(<BrandSetting {...props} />);
    await userEvent.click(screen.getByRole("button", { name: "Navy" }));
    await userEvent.click(screen.getByRole("button", { name: new RegExp(brandCopy.preview.open) }));
    expect(await screen.findByText("Nope.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });
});
