// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildCard, escapeHtml, senderHeadline } from "./card";
import { hashToken, isLinkToken, newDataKey, newLinkToken, openContent, sealContent } from "./keys";

const input = {
  senderName: "Ada Obi",
  subject: "Pricing deck v2",
  link: "https://tryclinton.com/m/abc",
  others: ["tunde@client.co"],
};

describe("buildCard", () => {
  it("carries the link, the sender and who else it went to, never the message itself", () => {
    const { html, text } = buildCard(input);
    expect(html).toContain('href="https://tryclinton.com/m/abc"');
    expect(html).toContain("Pricing deck v2");
    expect(html).toContain("Ada sent you a message");
    expect(html).toContain("Also sent to tunde@client.co.");
    expect(text).toContain(
      'I\'ve sent you a message: "Pricing deck v2". Read it here:\n\nhttps://tryclinton.com/m/abc',
    );
  });

  it("starts the inbox preview with who sent it and the subject, and shows the sender's initials", () => {
    const { html } = buildCard(input);
    expect(html.indexOf("Ada Obi sent you a message: Pricing deck v2")).toBeLessThan(
      html.indexOf("Ada sent you a message"),
    );
    expect(html).toMatch(/>AO<\/td>/);
  });

  it("stays trustworthy: the full link is written out under the button, and there are no images", () => {
    const { html } = buildCard(input);
    expect(html.split('href="https://tryclinton.com/m/abc"')).toHaveLength(3); // the button and the written-out link
    expect(html).toContain(">https://tryclinton.com/m/abc</a>");
    expect(html).not.toMatch(/<img|background-image|<script/i);
  });

  it("doesn't talk about privacy or withdrawing", () => {
    const { html, text } = buildCard(input);
    expect(`${html}\n${text}`).not.toMatch(/private|withdraw|24 hours/i);
  });

  it("puts the sender's headline under their name: from the signature, else the business", () => {
    const signed = buildCard({ ...input, signature: "Ada Obi\nFounder, Obi Studio\nobi.studio" });
    expect(signed.html).toContain(">Founder, Obi Studio</p>");
    expect(signed.text).toContain("Ada Obi\nFounder, Obi Studio");
    const business = buildCard({
      ...input,
      brand: { name: "Obi Studio", primaryColor: null, secondaryColor: null },
    });
    expect(business.html).toContain(">Obi Studio</p>");
    expect(senderHeadline("Ada", "x".repeat(200))).toHaveLength(90);
  });

  it("wears the sender's brand: wordmark, colours on the avatar, button and link, a secondary strip", () => {
    const brand = { name: "Acme & Co", primaryColor: "#0F766E", secondaryColor: "#D4A017" };
    const { html } = buildCard({ ...input, brand });
    expect(html).toMatch(/color:#0F766E;font-weight:800[^>]*>Acme &amp; Co</);
    expect(html).toContain('bgcolor="#0F766E"');
    expect(html).toContain("color:#0F766E;word-break:break-all");
    expect(html).toContain('bgcolor="#D4A017"');
    expect(html).not.toContain("#2E4CF6"); // not Clinton blue
    expect(html).not.toMatch(/<img/i); // never the logo: images hurt deliverability
  });

  it("keeps Clinton blue without a brand, and never lets an unchecked colour into the styles", () => {
    expect(buildCard(input).html).toContain('bgcolor="#2E4CF6"');
    const bad = buildCard({
      ...input,
      brand: { name: null, primaryColor: '#000000" onmouseover="x', secondaryColor: "red;background:url(x)" },
    }).html;
    expect(bad).not.toContain("onmouseover");
    expect(bad).not.toContain("url(x)");
    expect(bad).toContain('bgcolor="#2E4CF6"');
  });

  it("still makes sense without a subject", () => {
    const card = buildCard({ ...input, subject: "" });
    expect(card.text).toContain("I've sent you a message. Read it here:");
    expect(card.html).toContain("Ada Obi sent you a message.");
  });

  it("escapes anything hostile in the subject or name (no HTML injection)", () => {
    const { html } = buildCard({
      ...input,
      senderName: '<img src=x onerror="alert(1)">',
      subject: "<script>steal()</script>",
    });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;steal()&lt;/script&gt;");
  });

  it("omits the 'also sent to' line for a single recipient", () => {
    expect(buildCard({ ...input, others: [] }).html).not.toContain("Also sent to");
  });

  it("escapes all five HTML-special characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
});

describe("keys and link tokens", () => {
  it("seals content so only its own key opens it", () => {
    const key = newDataKey();
    const sealed = sealContent("Salary: ₦5m", key);
    expect(sealed).not.toContain("Salary");
    expect(openContent(sealed, key)).toBe("Salary: ₦5m");
    expect(() => openContent(sealed, newDataKey())).toThrow();
  });

  it("makes long, URL-safe tokens and stores only their hash", () => {
    const { token, hash } = newLinkToken();
    expect(isLinkToken(token)).toBe(true);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(token)).toBe(hash);
    expect(hash).not.toContain(token);
    expect(newLinkToken().token).not.toBe(token);
  });

  it("rejects malformed tokens before any database lookup", () => {
    expect(isLinkToken("short")).toBe(false);
    expect(isLinkToken("x".repeat(42) + "!")).toBe(false);
    expect(isLinkToken("../../etc/passwd")).toBe(false);
  });
});
