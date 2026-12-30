import { describe, expect, it } from "vitest";
import { lifecycleEmails } from "@/content/app/lifecycle-emails";
import { escapeHtml, renderLifecycleEmail } from "./lifecycle-email";

const links = {
  appUrl: "https://tryclinton.com",
  unsubscribeUrl: "https://tryclinton.com/unsubscribe?u=1&t=x",
};

describe("renderLifecycleEmail", () => {
  it("greets by first name, links to the next step, and always offers unsubscribe", () => {
    const r = renderLifecycleEmail("nudge_gmail", "Golu Kumar", links);
    expect(r.subject).toBe(lifecycleEmails.nudge_gmail.subject);
    expect(r.text).toContain("Hi Golu,");
    expect(r.text).toContain("Connect Gmail: https://tryclinton.com/dashboard");
    expect(r.text).toContain("Unsubscribe from these emails: https://tryclinton.com/unsubscribe?u=1&t=x");
    expect(r.html).toContain('href="https://tryclinton.com/dashboard"');
    expect(r.html).toContain("unsubscribe?u=1&amp;t=x");
  });

  it("numbers the steps, and says Hi without a name", () => {
    const r = renderLifecycleEmail("welcome", null, links);
    expect(r.text).toMatch(/^Hi,/);
    expect(r.text).toContain("1. Add Clinton AI to Chrome");
    expect(r.html).toContain("<ol");
  });

  it("escapes names, so nobody can put HTML into an email", () => {
    const r = renderLifecycleEmail("nudge_send", "<b>Eve</b>", links);
    expect(r.html).not.toContain("<b>Eve");
    expect(escapeHtml(`<a href="x">'&`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
  });

  it("never promises to delete an email from an inbox (trust rule 7)", () => {
    for (const kind of ["welcome", "nudge_gmail", "nudge_send"] as const) {
      expect(renderLifecycleEmail(kind, "Ada", links).text).not.toMatch(/delete|disappear|vanish/i);
    }
  });
});
