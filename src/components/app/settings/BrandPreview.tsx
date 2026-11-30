import Link from "next/link";
import { accentScope } from "@/components/safe-send/accent";
import { BrandHeader } from "@/components/safe-send/BrandHeader";
import { SenderAvatar } from "@/components/safe-send/SafeSendLetter";
import { appRoutes } from "@/config/routes";
import { brandCopy, brandPreviewSample as sample } from "@/content/app/brand";
import { viewCopy } from "@/content/app/safe-send";
import { cn } from "@/lib/cn";
import type { PageBrand } from "@/types/brand";

type Props = { brand: PageBrand; senderName: string; senderEmail: string };

/** A small, live picture of the Safe Send page with the brand as it's being edited. */
export function BrandPreview({ brand, senderName, senderEmail }: Props) {
  const scope = accentScope(brand.color);
  const first = senderName.split(" ")[0];
  return (
    <figure className="m-0">
      <figcaption className="mb-2 flex items-center justify-between gap-3 text-sm font-medium text-body">
        {brandCopy.preview.label}
        <Link href={appRoutes.settingsPreview} className="text-[13px] font-semibold text-brand-ink">
          {brandCopy.preview.open} &rarr;
        </Link>
      </figcaption>
      <div
        className={cn(
          scope.className,
          "stage-paper flex flex-col gap-4 rounded-3xl border border-line p-4 sm:p-6",
        )}
        style={scope.style}
      >
        <BrandHeader as="div" brand={brand} senderName={senderName} />
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <SenderAvatar name={senderName} size="size-9" />
              <p className="m-0 min-w-0 leading-tight">
                <span className="block text-[14px] font-semibold text-ink">{senderName}</span>
                <span className="block truncate text-[12px] text-muted">{senderEmail}</span>
              </p>
            </div>
            <p className="mt-4 mb-0 font-display text-[18px] leading-snug font-bold text-ink">
              {sample.subject}
            </p>
            <p className="mt-2 mb-0 text-[13px] text-body">
              {sample.excerpt}{" "}
              <span className="text-(--accent-deep) underline decoration-(--accent-mist)">
                {sample.excerptLink}
              </span>
            </p>
          </div>
          <p className="m-0 bg-(--accent-wash) px-4 py-3 text-[12px] text-(--accent-deep) sm:px-5">
            {viewCopy.window(first)} …
          </p>
        </div>
      </div>
      <p className="mt-3 mb-0 text-[13px] leading-relaxed text-muted">{brandCopy.preview.keeps}</p>
    </figure>
  );
}
