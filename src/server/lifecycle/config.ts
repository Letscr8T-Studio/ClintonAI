import "server-only";
import { z } from "zod";

// Welcome and nudge emails go through Resend (resend.com) from Clinton AI's own address. Optional:
// without RESEND_API_KEY and EMAIL_FROM nothing is sent (and nothing is marked as sent).

const schema = z.object({
  RESEND_API_KEY: z.string().startsWith("re_"),
  /** "Clinton AI <no-reply@tryclinton.com>": a domain verified in Resend. Nobody reads replies. */
  EMAIL_FROM: z.string().min(3).max(200),
});

export type MailEnv = { apiKey: string; from: string };

export function getMailEnv(): MailEnv | null {
  const parsed = schema.safeParse({
    RESEND_API_KEY: process.env.RESEND_API_KEY?.trim() || undefined,
    EMAIL_FROM: process.env.EMAIL_FROM?.trim() || undefined,
  });
  if (!parsed.success) return null;
  return { apiKey: parsed.data.RESEND_API_KEY, from: parsed.data.EMAIL_FROM };
}
