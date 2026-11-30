import { RecipientView } from "@/components/safe-send/RecipientView";
import { brandCopy, brandPreviewSample as sample } from "@/content/app/brand";
import type { PageBrand } from "@/types/brand";

type Props = {
  brand: PageBrand;
  senderName: string;
  senderEmail: string;
  signature: string | null;
  onOpenFull: () => void;
  opening: boolean;
};

/**
 * The real Safe Send page, shrunk, with the brand as it's being edited and a sample message.
 * Rendered "embedded" (no landmarks or h1) and hidden from assistive tech: it repeats the form.
 */
export function BrandPreview({ brand, senderName, senderEmail, signature, onOpenFull, opening }: Props) {
  return (
    <figure className="m-0 min-w-0">
      <figcaption className="mb-2 flex items-center justify-between gap-3 text-sm font-medium text-body">
        {brandCopy.preview.label}
        <button
          type="button"
          onClick={onOpenFull}
          disabled={opening}
          className="cursor-pointer text-[13px] font-semibold text-brand-ink disabled:cursor-wait disabled:opacity-60"
        >
          {opening ? brandCopy.preview.opening : brandCopy.preview.open} &rarr;
        </button>
      </figcaption>
      <div
        aria-hidden="true"
        inert
        className="pointer-events-none h-[540px] overflow-hidden rounded-3xl border border-line select-none"
      >
        <div style={{ zoom: 0.55 }}>
          <RecipientView
            embedded
            view={{
              kind: "readable",
              senderName,
              senderEmail,
              brand,
              recipientEmail: sample.recipientEmail,
              subject: sample.subject,
              sentAt: sample.sentAt,
              expiresAt: sample.sentAt,
              body: `${sample.body}${senderName.split(" ")[0]}`,
              signature,
            }}
          />
        </div>
      </div>
      <p className="mt-3 mb-0 text-[13px] leading-relaxed text-muted">{brandCopy.preview.keeps}</p>
    </figure>
  );
}
