import { LockIcon } from "@/components/ui/app-icons";
import { brandCopy } from "@/content/app/brand";
import { viewCopy as copy } from "@/content/app/safe-send";
import { initialsOf } from "@/lib/initials";
import { websiteLabel } from "@/lib/brand";
import type { PageBrand } from "@/types/brand";

type Props = {
  brand: PageBrand | null;
  /** Who sent it; absent on "link not valid", where we don't know. */
  senderName?: string;
  /** Inside the Settings preview: a plain div, since that page has its own header. */
  embedded?: boolean;
};

const pill =
  "inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white ring-1 ring-white/25 backdrop-blur-sm";

/**
 * The letterhead: a full-width band in the sender's primary colour with their logo (on a white
 * tile, so any logo reads), name, tagline and website, and always the "Private message" badge,
 * which no brand can remove. A thin secondary-colour rule finishes it.
 */
export function Masthead({ brand, senderName, embedded = false }: Props) {
  const Tag = embedded ? "div" : "header";
  const title = brand?.name ?? senderName ?? copy.fallbackTitle;
  return (
    <Tag className="letterhead relative text-white">
      {/* Same width as the sheet below, so the logo lines up with the letter's left edge. */}
      <div className="mx-auto flex max-w-[780px] flex-col gap-6 px-4 pt-9 pb-32 sm:flex-row sm:items-center sm:justify-between sm:pt-14 sm:pb-40">
        <div className="flex min-w-0 items-center gap-4">
          {brand?.logoUrl ? (
            <span className="inline-flex h-16 shrink-0 items-center justify-center rounded-2xl bg-white px-3.5 shadow-card">
              {/* A sender's own upload, served by our route; nothing for next/image to resize. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={brand.logoUrl}
                alt={brand.name ? "" : brandCopy.logo.alt(senderName ?? "")}
                className="max-h-11 max-w-[160px] object-contain"
              />
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 font-display text-lg font-bold ring-1 ring-white/25"
            >
              {initialsOf(title)}
            </span>
          )}
          <div className="min-w-0">
            <p className="m-0 font-display text-[22px] leading-tight font-bold tracking-tight break-words sm:text-[26px]">
              {title}
            </p>
            {brand?.tagline ? <p className="mt-1 mb-0 text-[14px] text-white">{brand.tagline}</p> : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {brand?.website ? (
            <a
              href={brand.website}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={`${pill} no-underline hover:bg-white/20`}
            >
              {websiteLabel(brand.website)}
              <span aria-hidden="true">&#8599;</span>
            </a>
          ) : null}
          <p className={`${pill} m-0`}>
            <LockIcon size={14} />
            {copy.privateBadge}
          </p>
        </div>
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-(--accent-2)" />
    </Tag>
  );
}
