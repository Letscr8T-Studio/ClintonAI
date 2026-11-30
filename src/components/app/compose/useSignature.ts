"use client";

import { useEffect, useState } from "react";
import { appendSignature, normalizeSignature, splitSignature } from "@/lib/signature";
import type { EmailDraft } from "@/types/emails";
import { DRAFT_HANDOFF_KEY } from "./useSendEmail";
import { handedOverDraft } from "./validate";

const lift = <T extends EmailDraft>(draft: T, text: string): T & { signed: boolean } => {
  const split = splitSignature(draft.body, text);
  return { ...draft, body: split.body, signed: split.signature !== null };
};

/**
 * The signature in Compose, and the email Compose starts with. The signature is on for every new
 * email when one is set, and can be left off any single email. It stays out of the text box (and
 * the AI check) and is added when the email is queued. An email coming back (the Outbox's Edit,
 * or Undo) has it lifted off again, so it is never added twice.
 */
export function useSignature(saved: string | null | undefined) {
  const text = normalizeSignature(saved);
  const [handoff] = useState(() => {
    const draft = handedOverDraft();
    return draft ? lift(draft, text) : null;
  });
  const [include, setInclude] = useState(handoff ? handoff.signed : Boolean(text));

  // The hand-off is read once; clear it so it doesn't come back on the next visit.
  useEffect(() => window.sessionStorage.removeItem(DRAFT_HANDOFF_KEY), []);

  return {
    text,
    include: include && Boolean(text),
    setInclude,
    /** The email handed over by the Outbox's Edit, without its signature, if any. */
    handoff,
    /** An email coming back after Undo: its text without the signature, and whether it had one. */
    take: <T extends EmailDraft>(draft: T) => lift(draft, text),
    /** What goes out: the message, plus the signature when it's on. */
    apply: (body: string) => (include ? appendSignature(body, text) : body),
    /** A fresh Compose: on (when set), or as the email that came back had it. */
    reset: (signed?: boolean) => setInclude(signed ?? Boolean(text)),
  };
}
