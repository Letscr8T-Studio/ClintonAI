import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { viewCopy } from "@/content/app/safe-send";
import { a11yViolations } from "@/test/a11y";
import type { PageBrand } from "@/types/brand";
import type { SafeSendViewModel } from "@/types/safe-send";
import { RecipientView } from "./RecipientView";

const readable: SafeSendViewModel = {
  kind: "readable",
  senderName: "Ada Obi",
  senderEmail: "ada@gmail.com",
  brand: null,
  recipientEmail: "kemi@client.co",
  subject: "Pricing deck v2",
  sentAt: "2026-10-31T10:00:00Z",
  expiresAt: "2026-11-01T10:00:00Z",
  body: "Hi Kemi,\n\nHere are the numbers (https://example.com/deck).",
  signature: null,
};

const brand: PageBrand = {
  name: "Acme Studio",
  tagline: "Brand design for growing teams",
  website: "https://www.acme.com",
  primaryColor: "#0F766E",
  secondaryColor: "#D4A017",
  logoUrl: "/api/brand/logo/0b1e1c1e-1111-4111-8111-111111111111.png",
};

describe("RecipientView", () => {
  it("shows the message as a letter: subject, from (real address), to, text and sign-off", async () => {
    const { container } = render(<RecipientView view={readable} />);
    expect(screen.getByRole("heading", { level: 1, name: "Pricing deck v2" })).toBeInTheDocument();
    expect(screen.getAllByText("Ada Obi").length).toBeGreaterThan(0);
    expect(screen.getByText("<ada@gmail.com>")).toBeInTheDocument();
    expect(screen.getByText("kemi@client.co")).toBeInTheDocument();
    expect(screen.getByText(/Here are the numbers/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/can withdraw this until/);
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("offers no reply, call or copy buttons: the reader replies from their inbox", () => {
    render(<RecipientView view={readable} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("a[href^='mailto:'], a[href^='tel:']")).toBeNull();
  });

  it("makes web addresses in the text clickable, safely", () => {
    render(<RecipientView view={readable} />);
    const link = screen.getByRole("link", { name: "https://example.com/deck" });
    expect(link).toHaveAttribute("href", "https://example.com/deck");
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow");
  });

  it("renders the body as text, never as HTML", () => {
    const { container } = render(
      <RecipientView view={{ ...readable, body: '<img src=x onerror="alert(1)"><script>x()</script>' }} />,
    );
    expect(container.querySelector("img[src='x']")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect(screen.getByText(/<script>x\(\)<\/script>/)).toBeInTheDocument();
  });

  it("puts the letter on the sender's letterhead: logo, name, tagline, website, both colours", async () => {
    const { container } = render(<RecipientView view={{ ...readable, brand }} />);
    expect(screen.getAllByText(/Acme Studio/).length).toBe(2); // letterhead and sign-off
    expect(screen.getByText(brand.tagline!)).toBeInTheDocument();
    expect(container.querySelector(`img[src='${brand.logoUrl}']`)).not.toBeNull();
    const site = screen.getAllByRole("link", { name: /acme\.com/ })[0]!;
    expect(site).toHaveAttribute("href", "https://www.acme.com");
    expect(site).toHaveAttribute("rel", "noopener noreferrer nofollow");
    const scope = container.firstChild as HTMLElement;
    expect(scope.style.getPropertyValue("--accent")).toBe("#0F766E");
    expect(scope.style.getPropertyValue("--accent-2")).toBe("#D4A017");
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("keeps the real sender address, the private badge and the Clinton AI footer under any brand", () => {
    render(<RecipientView view={{ ...readable, brand: { ...brand, name: "PayPal" } }} />);
    expect(screen.getByText("<ada@gmail.com>")).toBeInTheDocument();
    expect(screen.getAllByText(viewCopy.privateBadge).length).toBeGreaterThan(0);
    expect(screen.getByText(viewCopy.deliveredBy)).toBeInTheDocument();
  });

  it("names a logo shown without a business name", () => {
    render(<RecipientView view={{ ...readable, brand: { ...brand, name: null } }} />);
    expect(screen.getByRole("img", { name: "Ada Obi logo" })).toBeInTheDocument();
  });

  it("tells the reader it was withdrawn, by whom and from which address (trust rule 2)", async () => {
    const { container } = render(
      <RecipientView
        view={{
          kind: "withdrawn",
          senderName: "Ada Obi",
          senderEmail: "ada@gmail.com",
          brand,
          withdrawnAt: "2026-10-31T11:00:00Z",
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: viewCopy.withdrawnTitle })).toBeInTheDocument();
    expect(screen.getByText(viewCopy.withdrawnBy("Ada Obi"), { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/ada@gmail\.com/)).toBeInTheDocument();
    expect(screen.getAllByText("Acme Studio").length).toBeGreaterThan(0);
    expect(container.textContent).not.toMatch(/deleted from your inbox/i); // trust rule 7
    expect(await a11yViolations(container)).toEqual([]);
  });

  it.each([
    [
      { kind: "expired", senderName: "Ada", senderEmail: "ada@gmail.com", brand: null } as const,
      viewCopy.expiredTitle,
    ],
    [{ kind: "not_found" } as const, viewCopy.notFoundTitle],
  ])("explains %o", async (view, title) => {
    const { container } = render(<RecipientView view={view} />);
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(await a11yViolations(container)).toEqual([]);
  });

  it("signs off with the sender's own signature, links clickable, without repeating their name", () => {
    render(
      <RecipientView view={{ ...readable, signature: "Ada Obi\nFounder, Obi Studio\nhttps://obi.studio" }} />,
    );
    expect(screen.getByText(/Founder, Obi Studio/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "https://obi.studio" })).toHaveAttribute(
      "rel",
      "noopener noreferrer nofollow",
    );
    // Letterhead, From line and sign-off: the signature's own first line isn't shown again.
    expect(screen.getAllByText("Ada Obi")).toHaveLength(3);
  });
});
