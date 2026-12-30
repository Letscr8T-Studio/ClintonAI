import { usageCopy } from "@/content/app/usage";
import { cn } from "@/lib/cn";

/** "Upgrade to Pro" after a monthly-limit message: opens Settings → Your plan. */
export function UpgradeLink({ className, onBrand = false }: { className?: string; onBrand?: boolean }) {
  return (
    <a
      href={usageCopy.upgradeHref}
      className={cn(
        "inline-flex min-h-8 items-center rounded-full px-3.5 text-[13px] font-semibold no-underline",
        onBrand ? "bg-white text-brand-ink hover:bg-brand-wash" : "bg-brand text-white hover:bg-brand-deep",
        className,
      )}
    >
      {usageCopy.upgrade} <span aria-hidden="true">&nbsp;→</span>
    </a>
  );
}
