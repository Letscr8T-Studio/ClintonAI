import { palette } from "@/config/brand";
import {
  lifecycleEmails,
  lifecycleFooter as footer,
  type LifecycleKind,
} from "@/content/app/lifecycle-emails";

// Renders a welcome or nudge email as HTML (inline styles: inboxes ignore stylesheets) and plain
// text. Pure. Every value from a person (their name) is escaped.

export type Rendered = { subject: string; html: string; text: string };
type Links = { appUrl: string; unsubscribeUrl: string };

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const p = (s: string) =>
  `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${palette.navy}">${escapeHtml(s)}</p>`;

export function renderLifecycleEmail(kind: LifecycleKind, name: string | null, links: Links): Rendered {
  const e = lifecycleEmails[kind];
  const cta = `${links.appUrl}${e.cta.path}`;
  const steps = e.steps?.length
    ? `<ol style="margin:0 0 20px;padding-left:22px;font-size:16px;line-height:1.6;color:${palette.navy}">${e.steps
        .map((s) => `<li style="margin-bottom:8px">${escapeHtml(s)}</li>`)
        .join("")}</ol>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:${palette.warmWhite};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(e.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${palette.white};border-radius:20px;border:1px solid ${palette.line}">
<tr><td style="padding:32px 32px 8px">
<p style="margin:0 0 24px;font-size:18px;font-weight:700;color:${palette.brand}">Clinton AI</p>
${p(footer.greeting(name))}${e.intro.map(p).join("")}${steps}
<p style="margin:8px 0 24px"><a href="${escapeHtml(cta)}" style="display:inline-block;background:${palette.brand};color:${palette.white};text-decoration:none;font-weight:600;font-size:16px;padding:12px 22px;border-radius:999px">${escapeHtml(e.cta.label)}</a></p>
${e.outro.map(p).join("")}${p(footer.signOff)}
</td></tr></table>
<p style="max-width:560px;margin:16px auto 0;font-size:12px;line-height:1.5;color:${palette.muted}">${escapeHtml(footer.why)} <a href="${escapeHtml(links.unsubscribeUrl)}" style="color:${palette.muted}">${escapeHtml(footer.unsubscribe)}</a>.</p>
</td></tr></table></body></html>`;
  const text = [
    footer.greeting(name),
    ...e.intro,
    ...(e.steps ?? []).map((s, i) => `${i + 1}. ${s}`),
    `${e.cta.label}: ${cta}`,
    ...e.outro,
    footer.signOff,
    "--",
    footer.why,
    `${footer.unsubscribe}: ${links.unsubscribeUrl}`,
  ].join("\n\n");
  return { subject: e.subject, html, text };
}
