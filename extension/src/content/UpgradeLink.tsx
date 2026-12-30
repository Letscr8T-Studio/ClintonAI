import { usageCopy } from "@/content/app/usage";
import { links } from "../config";

/** "Upgrade to Pro" under a monthly-limit message: opens tryclinton.com Settings → Your plan. */
export function UpgradeLink() {
  return (
    <a
      href={`${links.settings}#plan`}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 inline-flex min-h-8 w-fit items-center rounded-full bg-brand px-3.5 text-xs font-semibold text-white no-underline hover:bg-brand-deep"
    >
      {usageCopy.upgrade} <span aria-hidden="true">&nbsp;→</span>
    </a>
  );
}
