import "server-only";
import { palette } from "@/config/brand";
import { cardCopy as copy } from "@/content/app/safe-send";

// The Safe Send card's HTML. Email clients are not browsers: tables for layout, every style inline,
// no images (blocked by default and a spam signal), no web fonts, and a button that is a styled
// link inside a table cell so Outlook draws it too. Every value passed in is already escaped.

export type CardParts = {
  sender: string;
  first: string;
  initials: string;
  /** Under the name: their job line or business. */
  headline: string | null;
  preheader: string;
  subject: string | null;
  href: string;
  others: string | null;
  /** The sender's business name: the wordmark at the top. */
  business: string | null;
  /** The sender's brand colours (#RRGGBB, checked); ours when unset. */
  primary: string | null;
  secondary: string | null;
};

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const text = (size: number, color: string, extra = "") =>
  `font-family:${FONT};font-size:${size}px;line-height:1.5;color:${color};${extra}`;
const row = (inner: string, padding: string) =>
  `<tr><td align="center" style="padding:${padding}">${inner}</td></tr>`;

/** Hidden inbox preview, padded so the email's first words don't follow it into the preview. */
const hidden = (line: string) =>
  `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${line}${"&#8199;&#65279;&#847;".repeat(40)}</div>`;

/** A round initials tile in its own table, so a long name beside it can't stretch it. */
const avatar = (initials: string, color: string, ring: string) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>
  <td width="76" height="76" align="center" valign="middle" bgcolor="${color}" style="width:76px;height:76px;border-radius:50%;border:3px solid ${ring};${text(26, palette.white, "font-weight:700;line-height:76px;letter-spacing:0.5px")}">${initials}</td>
</tr></table>`;

const button = (href: string, color: string) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>
  <td bgcolor="${color}" style="border-radius:999px">
    <a href="${href}" style="display:inline-block;padding:13px 34px;${text(16, palette.white, "font-weight:600;text-decoration:none;border-radius:999px")}">${copy.button}</a>
  </td>
</tr></table>`;

export function cardHtml(p: CardParts): string {
  const accent = p.primary ?? palette.brand;
  const ring = p.secondary ?? palette.white;
  const top = p.secondary
    ? `<tr><td height="5" bgcolor="${p.secondary}" style="height:5px;line-height:5px;font-size:0">&nbsp;</td></tr>`
    : "";
  const wordmark = p.business
    ? row(
        `<span style="${text(20, accent, "font-weight:800;letter-spacing:-0.3px")}">${p.business}</span>`,
        "26px 28px 0",
      )
    : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${p.subject ?? p.sender}</title></head>
<body style="margin:0;padding:0;background:${palette.warmWhite}">
${hidden(p.preheader)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${palette.warmWhite}">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${palette.white}" style="max-width:520px;border:1px solid ${palette.line};border-radius:18px;overflow:hidden">
  ${top}
  ${wordmark}
  ${row(`<p style="margin:0;${text(22, palette.navy, "font-weight:600;line-height:1.3")}">${copy.headline(p.first)}</p>`, p.business ? "22px 28px 0" : "34px 28px 0")}
  ${row(avatar(p.initials, accent, ring), "24px 28px 0")}
  ${row(`<p style="margin:0;${text(18, palette.navy, "font-weight:600")}">${p.sender}</p>${p.headline ? `<p style="margin:4px 0 0;${text(14, palette.muted)}">${p.headline}</p>` : ""}`, "14px 28px 0")}
  ${p.subject ? row(`<p style="margin:0;padding:14px 18px;background:${palette.warmWhite};border-radius:12px;${text(15, palette.body, "font-weight:600")}">${p.subject}</p>`, "22px 28px 0") : ""}
  ${row(button(p.href, accent), "24px 28px 0")}
  ${row(`<p style="margin:0;${text(12, palette.subtle)}">${copy.orOpen} <a href="${p.href}" style="color:${accent};word-break:break-all">${p.href}</a></p>`, "18px 28px 26px")}
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">
  ${p.others ? row(`<p style="margin:0;${text(13, palette.muted)}">${p.others}</p>`, "16px 16px 0") : ""}
  ${row(`<p style="margin:0;${text(12, palette.subtle)}">${copy.footer}<br><a href="https://tryclinton.com" style="color:${palette.subtle}">${copy.sentWith}</a></p>`, "18px 16px 0")}
</table>
</td></tr>
</table>
</body></html>`;
}
