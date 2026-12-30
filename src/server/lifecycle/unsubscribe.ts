import "server-only";
import { createHmac } from "node:crypto";
import { getAppUrl, getCronSecret } from "@/server/env";
import { safeEqual } from "@/server/secure-compare";

// Unsubscribe links: the user id and an HMAC of it, so a link only ever unsubscribes its own
// person and nobody can unsubscribe someone else by guessing.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sign(userId: string, secret: string): string {
  return createHmac("sha256", secret).update(`unsubscribe:${userId}`).digest("base64url");
}

/** Null when CRON_SECRET isn't set: then no email is sent either. */
export function unsubscribeUrl(userId: string): string | null {
  const secret = getCronSecret();
  if (!secret) return null;
  const q = new URLSearchParams({ u: userId, t: sign(userId, secret) });
  return `${getAppUrl()}/unsubscribe?${q}`;
}

/** The user id when the link is genuine, else null. */
export function verifyUnsubscribe(u: unknown, t: unknown): string | null {
  const secret = getCronSecret();
  if (!secret || typeof u !== "string" || typeof t !== "string" || !UUID.test(u)) return null;
  return safeEqual(t, sign(u, secret)) ? u : null;
}
