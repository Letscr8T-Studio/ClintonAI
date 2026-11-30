import { LockIcon } from "@/components/ui/app-icons";
import { brandCopy } from "@/content/app/brand";
import { viewCopy as copy } from "@/content/app/safe-send";
import { websiteLabel } from "@/lib/brand";
import type { PageBrand } from "@/types/brand";

type Props = {
  brand: PageBrand | null;
  /** Names the logo when the brand has no name of its own. */
  senderName?: string;
  /** "header" on the page; "div" inside the Settings preview, which sits in another page. */
  as?: "header" | "div";
};

/**
 * The top of a Safe Send page: the sender's logo, name, tagline and website when they've set
 * them, and always the "Private message" badge, which no brand can remove.
 */
export function BrandHeader({ brand, senderName, as: Tag = "header" }: Props) {
  const name = brand?.name;
  return (
    <Tag className="flex flex-col items-center gap-4 text-center">
      {brand && (brand.logoUrl || name) ? (
        <div className="flex flex-col items-center gap-2">
          {brand.logoUrl ? (
            // A sender's own upload, served by our route; there is nothing for next/image to resize.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={brand.logoUrl}
              alt={name ? "" : brandCopy.logo.alt(senderName ?? "")}
              className="max-h-16 max-w-[220px] object-contain"
            />
          ) : null}
          {name ? (
            <p className="m-0 font-display text-[22px] leading-tight font-bold tracking-tight text-ink">
              {name}
            </p>
          ) : null}
          {brand.tagline ? <p className="m-0 max-w-[420px] text-[14px] text-muted">{brand.tagline}</p> : null}
          {brand.website ? (
            <a
              href={brand.website}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="text-[14px] font-semibold text-(--accent-deep) underline decoration-(--accent-mist) underline-offset-2 hover:decoration-(--accent)"
            >
              {websiteLabel(brand.website)}
            </a>
          ) : null}
        </div>
      ) : null}
      <p className="m-0 inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3.5 py-1.5 text-[13px] font-medium text-body">
        <LockIcon size={15} />
        {copy.privateBadge}
      </p>
    </Tag>
  );
}
