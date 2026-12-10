import { ArrowRight } from "@/components/ui/icons";
import { site } from "@/config/site";
import { extensionCopy as copy } from "@/content/app/extension";
import { cn } from "@/lib/cn";

type Props = {
  /** "row" inside Home's getting-started list; "card" for Settings. */
  variant?: "row" | "card";
  className?: string;
};

/** The Chrome extension: what it does and an "Add to Chrome" link to its store page (new tab). */
export function ExtensionCard({ variant = "card", className }: Props) {
  const link = (
    <a
      href={site.chromeWebStoreUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-night px-4 text-sm font-semibold text-white no-underline hover:bg-brand-deep"
    >
      {copy.button}
      <ArrowRight size={14} />
      <span className="sr-only">{copy.opensNewTab}</span>
    </a>
  );

  if (variant === "row") {
    return (
      <div
        className={cn("flex flex-col gap-3 rounded-2xl bg-paper p-4 sm:flex-row sm:items-center", className)}
      >
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[15px] font-semibold text-ink">
            {copy.cardTitle}{" "}
            <span className="ml-1 rounded-full bg-line-soft px-2 py-0.5 align-middle text-[11px] font-medium text-muted">
              {copy.homeLabel}
            </span>
          </p>
          <p className="m-0 mt-1 text-sm text-muted">{copy.cardBody}</p>
        </div>
        <div className="shrink-0">{link}</div>
      </div>
    );
  }

  return (
    <div className={cn("rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-7", className)}>
      <p className="m-0 text-[15px] font-semibold text-ink">{copy.cardTitle}</p>
      <p className="m-0 mt-1 text-sm text-muted">{copy.cardBody}</p>
      <div className="mt-4">{link}</div>
      <p className="m-0 mt-3 text-[13px] text-muted">{copy.works}</p>
    </div>
  );
}
