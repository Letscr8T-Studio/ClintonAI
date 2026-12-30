"use client";

import { useState } from "react";
import { emailActionErrors } from "@/content/app/outbox";
import type { EmailDraft } from "@/types/emails";

/** Hands a draft from the Outbox ("Edit") to Compose, once, within this browser tab. */
export const DRAFT_HANDOFF_KEY = "clinton-compose-draft";

/** Keeps a draft for Compose to pick up next time it opens (e.g. after connecting Gmail). */
export function keepDraftForLater(draft: EmailDraft): void {
  try {
    window.sessionStorage.setItem(DRAFT_HANDOFF_KEY, JSON.stringify(draft));
  } catch {
    // Private mode or full storage: the email can be written again.
  }
}

type SendOptions = {
  delaySeconds: number;
  /** Send later: an ISO time instead of the Smart Delay. */
  sendAt?: string;
  trackOpens: boolean;
  findingsCount: number;
  findingsAccepted: number;
  safeSend: boolean;
  checkIds: string[];
};

/**
 * The email just sent, for the Undo bar. `immediate`: Smart Delay was off, so it has already left.
 * `scheduled`: Send later, so Undo stays possible until that time.
 */
export type SentEmail = {
  id: string;
  sendAt: string;
  immediate: boolean;
  scheduled: boolean;
  safeSend: boolean;
};

type Json = {
  ok: boolean;
  error?: string;
  upgrade?: boolean;
  id?: string;
  sendAt?: string;
  draft?: EmailDraft;
};

/** A refusal in the server's words; `upgrade` when it's a monthly limit Pro lifts. */
class ApiError extends Error {
  constructor(
    message: string,
    readonly upgrade: boolean,
  ) {
    super(message);
  }
}

async function post(url: string, body?: object): Promise<Json> {
  const res = await fetch(url, {
    method: "POST",
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const json = (await res.json()) as Json;
  if (!json.ok) throw new ApiError(json.error ?? emailActionErrors.failed, json.upgrade === true);
  return json;
}

/**
 * Puts the email in the Outbox and keeps the user in Compose, with the Undo bar. Undo takes the
 * email back out while it still waits (the Outbox's Edit), returning its draft.
 */
export function useSendEmail() {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const [sent, setSent] = useState<SentEmail | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [undoError, setUndoError] = useState<string | null>(null);

  const send = async (draft: EmailDraft, options: SendOptions): Promise<boolean> => {
    setSending(true);
    setError(null);
    setUpgrade(false);
    try {
      const json = await post("/api/emails", { ...draft, ...options });
      setSent({
        id: json.id!,
        sendAt: json.sendAt!,
        immediate: options.delaySeconds === 0 && !options.sendAt,
        scheduled: Boolean(options.sendAt),
        safeSend: options.safeSend,
      });
      setUndoError(null);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : emailActionErrors.failed);
      setUpgrade(e instanceof ApiError && e.upgrade);
      return false;
    } finally {
      setSending(false);
    }
  };

  const undo = async (): Promise<(EmailDraft & { safeSend: boolean }) | null> => {
    if (!sent) return null;
    setUndoing(true);
    setUndoError(null);
    try {
      const { draft } = await post(`/api/emails/${sent.id}/edit`);
      setSent(null);
      return draft ? { ...draft, safeSend: sent.safeSend } : null;
    } catch (e) {
      setUndoError(e instanceof Error ? e.message : emailActionErrors.failed);
      return null;
    } finally {
      setUndoing(false);
    }
  };

  const dismiss = () => setSent(null);

  return { send, sending, error, upgrade, sent, undo, undoing, undoError, dismiss };
}
