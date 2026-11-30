import { websiteLabel } from "@/lib/brand";
import { linkify } from "@/lib/linkify";
import { signOffLines } from "@/lib/signature";
import type { SafeSendViewModel } from "@/types/safe-send";
import { SenderAvatar } from "./SenderAvatar";

type Readable = Extract<SafeSendViewModel, { kind: "readable" }>;

export const letterLink =
  "text-(--accent-ink) underline decoration-(--accent-2) decoration-2 underline-offset-[3px] hover:decoration-(--accent-ink)";

/** Text with its web addresses as links (http(s) only, never HTML). */
export function Linked({ text }: { text: string }) {
  return linkify(text).map((piece, i) =>
    piece.href ? (
      <a key={i} href={piece.href} target="_blank" rel="noopener noreferrer nofollow" className={letterLink}>
        {piece.text}
      </a>
    ) : (
      piece.text
    ),
  );
}

/**
 * The foot of the letter: the sender's avatar and name, then their own signature (set in
 * Settings) or, without one, their business and website.
 */
export function SignOff({ view }: { view: Readable }) {
  const brand = view.brand;
  const lines = view.signature ? signOffLines(view.signature, view.senderName) : null;
  return (
    <div className="mt-14 flex items-start gap-4 border-t border-line pt-8">
      <SenderAvatar name={view.senderName} />
      <div className="min-w-0 pt-0.5 leading-snug">
        <p className="m-0 text-[16px] font-semibold text-ink">{view.senderName}</p>
        {lines ? (
          <p className="mt-1 mb-0 text-[14px] leading-relaxed break-words whitespace-pre-line text-muted">
            <Linked text={lines.join("\n")} />
          </p>
        ) : (
          <p className="mt-0.5 mb-0 text-[14px] break-words text-muted">
            {brand?.name ?? view.senderEmail}
            {brand?.website ? (
              <>
                {" · "}
                <a
                  href={brand.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className={letterLink}
                >
                  {websiteLabel(brand.website)}
                </a>
              </>
            ) : null}
          </p>
        )}
      </div>
    </div>
  );
}
