"use client";

import { ConnectButton } from "@/components/app/gmail/ConnectButton";
import { appRoutes } from "@/config/routes";
import { outboxCopy as copy } from "@/content/app/outbox";
import type { OutboxEmail } from "@/types/emails";
import { EmailBadges } from "./EmailBadges";

export type FailedAction = "retry" | "edit-failed" | "discard";

type Props = {
  emails: OutboxEmail[];
  gmailConnected: boolean;
  busyId: string | null;
  onAction: (email: OutboxEmail, action: FailedAction) => void;
};

const button =
  "inline-flex min-h-10 cursor-pointer items-center rounded-xl px-4 text-sm font-semibold disabled:cursor-wait disabled:opacity-60";

/**
 * Emails that never reached anyone, with what to do next: connect Gmail when that's the problem,
 * try again (same text, sent now), edit (back to Compose), or discard.
 */
export function FailedList({ emails, gmailConnected, busyId, onAction }: Props) {
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {emails.map((email) => {
        const busy = busyId === email.id;
        const hasFiles = email.attachments.length > 0;
        const canRetry = Boolean(email.textKept) && !hasFiles && gmailConnected;
        const note = !email.textKept ? copy.textGone : hasFiles ? copy.filesGone : null;
        return (
          <li
            key={email.id}
            className="rounded-[24px] border border-danger/30 bg-danger-bg/40 px-5 py-4"
            aria-busy={busy || undefined}
          >
            <p className="m-0 flex items-center gap-2">
              <span className="truncate font-semibold text-ink">{email.subject || copy.noSubject}</span>
              <EmailBadges email={email} />
            </p>
            <p className="m-0 mt-0.5 truncate text-sm text-muted">{copy.to(email.to.join(", "))}</p>
            {email.failureReason ? (
              <p className="m-0 mt-2 text-[13px] text-danger-ink">{email.failureReason}</p>
            ) : null}
            {note ? <p className="m-0 mt-1 text-[13px] text-muted">{note}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!gmailConnected ? (
                <ConnectButton label={copy.connectGmail} returnTo={appRoutes.outbox} compact />
              ) : null}
              {canRetry ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onAction(email, "retry")}
                  className={`${button} bg-brand text-white hover:bg-brand-deep`}
                >
                  {busy ? copy.working : copy.retry}
                </button>
              ) : null}
              {email.textKept ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onAction(email, "edit-failed")}
                  className={`${button} border border-line-strong bg-surface text-ink hover:bg-paper`}
                >
                  {copy.edit}
                </button>
              ) : null}
              <button
                type="button"
                disabled={busy}
                onClick={() => onAction(email, "discard")}
                className={`${button} text-muted hover:text-ink`}
              >
                {copy.discard}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
