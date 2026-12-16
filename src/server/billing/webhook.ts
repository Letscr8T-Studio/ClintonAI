import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Bachs webhook signatures (docs.bachs.io/guides/webhooks/overview): HMAC-SHA256, hex, of
// "{timestamp}.{raw body}", sent as X-Bachs-Signature-V2 "t=…,v1=…" (several v1 while a secret
// rotates) or the older X-Bachs-Timestamp + X-Bachs-Signature pair.

/** Deliveries older (or newer) than this are refused, so a captured one can't be replayed later. */
export const TOLERANCE_SECONDS = 300;

function sameHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

/** True only for a fresh delivery signed with our secret. Checks the raw body, before parsing. */
export function verifyBachsSignature(
  rawBody: string,
  headers: Headers,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  let timestamp: string | null = null;
  let signatures: string[] = [];
  // The dashboard calls it "Bachs-Signature"; the API docs "X-Bachs-Signature-V2". Accept both.
  const plain = headers.get("bachs-signature") ?? headers.get("x-bachs-signature");
  const v2 = headers.get("x-bachs-signature-v2") ?? (plain?.includes("t=") ? plain : null);
  if (v2) {
    for (const part of v2.split(",")) {
      const [key, value] = part.trim().split("=", 2);
      if (key === "t") timestamp = value ?? null;
      if (key === "v1" && value) signatures.push(value);
    }
  } else {
    timestamp = headers.get("x-bachs-timestamp");
    const v1 = headers.get("x-bachs-signature");
    signatures = v1 ? [v1] : [];
  }
  if (!timestamp || !/^\d+$/.test(timestamp) || !signatures.length) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > TOLERANCE_SECONDS) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return signatures.some((s) => sameHex(s, expected));
}

/** The customer a subscription event is about, whichever shape its `data` has. */
export function eventCustomerId(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const c = d.customer;
  if (typeof c === "string") return c;
  if (c && typeof c === "object" && typeof (c as Record<string, unknown>).customer_id === "string")
    return (c as Record<string, string>).customer_id!;
  return typeof d.customer_id === "string" ? d.customer_id : null;
}
