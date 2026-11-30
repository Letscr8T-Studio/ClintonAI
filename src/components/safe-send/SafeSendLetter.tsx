import { LocalTime } from "@/components/ui/LocalTime";
import { viewCopy as copy } from "@/content/app/safe-send";
import { websiteLabel } from "@/lib/brand";
import { linkify } from "@/lib/linkify";
import type { SafeSendViewModel } from "@/types/safe-send";
import { SenderAvatar } from "./SenderAvatar";

type Readable = Extract<SafeSendViewModel, { kind: "readable" }>;

const link =
  "text-(--accent-ink) underline decoration-(--accent-2) decoration-2 underline-offset-[3px] hover:decoration-(--accent-ink)";

/** The sign-off: the person, then their business and website, like the foot of a letter. */
function Signature({ view }: { view: Readable }) {
  const brand = view.brand;
  return (
    <div className="mt-14 flex items-center gap-4 border-t border-line pt-8">
      <SenderAvatar name={view.senderName} />
      <p className="m-0 min-w-0 leading-snug">
        <span className="block text-[16px] font-semibold text-ink">{view.senderName}</span>
        <span className="block text-[14px] break-words text-muted">
          {brand?.name ?? view.senderEmail}
          {brand?.website ? (
            <>
              {" · "}
              <a href={brand.website} target="_blank" rel="noopener noreferrer nofollow" className={link}>
                {websiteLabel(brand.website)}
              </a>
            </>
          ) : null}
        </span>
      </p>
    </div>
  );
}

/**
 * A Safe Send message as a letter on the sender's letterhead: when it was sent, the subject as
 * its headline, who it's from (always the real address) and to, the text in reading type (links
 * clickable, never HTML), and a sign-off. Replies happen in the reader's own inbox.
 */
export function SafeSendLetter({ view, embedded = false }: { view: Readable; embedded?: boolean }) {
  const Title = embedded ? "p" : "h1";
  return (
    <article className="cl-rise overflow-hidden rounded-[28px] border border-line bg-surface shadow-mock">
      <div className="px-6 pt-9 pb-10 sm:px-14 sm:pt-12 sm:pb-14">
        <header>
          <p className="m-0 flex items-center gap-3 text-[12px] font-semibold tracking-[0.14em] text-(--accent-ink) uppercase">
            <span aria-hidden="true" className="h-0.5 w-7 rounded-full bg-(--accent-2)" />
            {view.sentAt ? (
              <span>
                {copy.sent} <LocalTime iso={view.sentAt} />
              </span>
            ) : (
              copy.privateBadge
            )}
          </p>
          <Title className="mt-4 mb-0 font-display text-[clamp(28px,4.2vw,42px)] leading-[1.1] font-bold tracking-[-0.03em] break-words text-ink">
            {view.subject || copy.noSubject}
          </Title>
          <dl className="mt-8 mb-0 grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 rounded-2xl bg-paper px-5 py-4 text-[14px]">
            <dt className="text-muted">{copy.from}</dt>
            <dd className="m-0 break-words">
              <span className="font-semibold text-ink">{view.senderName}</span>{" "}
              <span className="text-muted">&lt;{view.senderEmail}&gt;</span>
            </dd>
            <dt className="text-muted">{copy.to}</dt>
            <dd className="m-0 break-words text-ink">{view.recipientEmail}</dd>
          </dl>
        </header>
        <div className="mt-10 text-[17px] leading-[1.8] break-words whitespace-pre-wrap text-body">
          {linkify(view.body).map((piece, i) =>
            piece.href ? (
              <a
                key={i}
                href={piece.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className={link}
              >
                {piece.text}
              </a>
            ) : (
              piece.text
            ),
          )}
        </div>
        <Signature view={view} />
      </div>
    </article>
  );
}
