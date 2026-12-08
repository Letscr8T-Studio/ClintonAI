"use client";

import Link from "next/link";
import { appRoutes } from "@/config/routes";
import { outboxCopy as copy } from "@/content/app/outbox";
import type { OutboxEmail } from "@/types/emails";
import { FailedList } from "./FailedList";
import { HistoryList } from "./HistoryList";
import { useOutboxActions } from "./useOutboxActions";
import { WaitingCard } from "./WaitingCard";

type Props = { emails: OutboxEmail[]; gmailConnected?: boolean };

const sectionTitle = "m-0 mb-3 font-mono text-xs tracking-wider text-muted uppercase";

/**
 * The Outbox: waiting emails with live countdowns, then any that couldn't be sent (with what to do
 * next), what was sent, and what was cancelled.
 */
export function OutboxView({ emails, gmailConnected = true }: Props) {
  const { busyId, error, act, withdraw } = useOutboxActions(emails);

  const waiting = emails.filter((e) => e.status === "held" || e.status === "sending");
  const sent = emails.filter((e) => e.status === "sent");
  const failed = emails.filter((e) => e.status === "failed");
  const cancelled = emails.filter((e) => e.status === "cancelled");

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-[clamp(32px,4vw,44px)] font-bold tracking-[-0.04em]">
            {copy.title}
          </h1>
          <p className="mt-2 mb-0 max-w-[560px] text-muted">{copy.body}</p>
        </div>
        <Link
          href={appRoutes.compose}
          className="hidden min-h-11 items-center rounded-2xl bg-brand px-5 text-sm font-semibold text-white no-underline shadow-cta hover:bg-brand-deep sm:inline-flex"
        >
          {copy.compose}
        </Link>
      </header>

      {error ? (
        <p
          role="alert"
          className="m-0 rounded-2xl bg-danger-bg px-4 py-3 text-sm font-medium text-danger-ink"
        >
          {error}
        </p>
      ) : null}

      <section aria-labelledby="waiting-h">
        <h2 id="waiting-h" className={sectionTitle}>
          {copy.waitingTitle}
        </h2>
        {waiting.length ? (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {waiting.map((email) => (
              <WaitingCard
                key={email.id}
                email={email}
                busy={busyId === email.id}
                onAction={(a) => act(email, a)}
              />
            ))}
          </ul>
        ) : (
          <p className="m-0 rounded-[24px] border border-dashed border-line-strong px-5 py-6 text-sm text-muted">
            {copy.waitingEmpty}
          </p>
        )}
      </section>

      {failed.length ? (
        <section aria-labelledby="failed-h">
          <h2 id="failed-h" className={sectionTitle}>
            {copy.couldntSendTitle}
          </h2>
          <p className="m-0 mb-3 text-sm text-muted">{copy.couldntSendBody}</p>
          <FailedList emails={failed} gmailConnected={gmailConnected} busyId={busyId} onAction={act} />
        </section>
      ) : null}

      <section aria-labelledby="sent-h">
        <h2 id="sent-h" className={sectionTitle}>
          {copy.sentTitle}
        </h2>
        <HistoryList emails={sent} empty={copy.sentEmpty} busyId={busyId} onWithdraw={withdraw} />
      </section>

      {cancelled.length ? (
        <section aria-labelledby="cancelled-h">
          <h2 id="cancelled-h" className={sectionTitle}>
            {copy.cancelledTitle}
          </h2>
          <HistoryList emails={cancelled} empty="" />
        </section>
      ) : null}
    </div>
  );
}
