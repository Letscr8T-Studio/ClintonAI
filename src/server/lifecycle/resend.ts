import "server-only";
import type { MailEnv } from "./config";

export type Mail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** One-click unsubscribe (RFC 8058): Gmail and Yahoo show an Unsubscribe button. */
  unsubscribeUrl: string;
};

/** Sends one email through Resend's API. Throws with the status only, never the key or address. */
export async function sendMail(env: MailEnv, mail: Mail, fetchImpl: typeof fetch = fetch): Promise<void> {
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.from,
      to: [mail.to],
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      headers: {
        "List-Unsubscribe": `<${mail.unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend refused the email: ${res.status}`);
}
