// The email signature: plain text, added under the message with one blank line between. Pure, so
// Compose, the server and the Safe Send page agree on exactly where the message ends.

export const SIGNATURE_MAX = 1000;
export const SIGNATURE_MAX_LINES = 12;
const GAP = "\n\n";

/** Unix line ends, no trailing spaces on lines, no blank lines around it. */
export function normalizeSignature(signature: string | null | undefined): string {
  return (signature ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

const trimEnd = (text: string) => text.replace(/\s+$/, "");

/** The message with the signature under it. Adds nothing if it's empty or already there. */
export function appendSignature(body: string, signature: string | null | undefined): string {
  const sig = normalizeSignature(signature);
  const text = trimEnd(body);
  if (!sig || text.endsWith(GAP + sig) || text === sig) return body;
  return `${text}${GAP}${sig}`;
}

/**
 * The reverse: if the text ends with this signature, the message without it and the signature.
 * Otherwise the text unchanged (the signature was left off, or has changed since).
 */
export function splitSignature(
  body: string,
  signature: string | null | undefined,
): { body: string; signature: string | null } {
  const sig = normalizeSignature(signature);
  const text = trimEnd(body);
  if (!sig || !text.endsWith(GAP + sig)) return { body, signature: null };
  return { body: text.slice(0, -(GAP.length + sig.length)), signature: sig };
}

/** Its lines for a sign-off under the sender's name: a first line that repeats the name is dropped. */
export function signOffLines(signature: string, senderName: string): string[] {
  const lines = normalizeSignature(signature).split("\n");
  const first = lines[0]?.trim().toLowerCase();
  return first === senderName.trim().toLowerCase() ? lines.slice(1) : lines;
}
