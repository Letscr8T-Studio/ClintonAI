"use client";

import { useState } from "react";
import { ArrowRight } from "@/components/ui/icons";
import { appRoutes, type GmailReturnPath } from "@/config/routes";
import { gmailCopy as copy } from "@/content/app/gmail";
import { cn } from "@/lib/cn";

type Props = {
  label: string;
  /** The page to come back to after Google (Home when not given). */
  returnTo?: GmailReturnPath;
  /** Runs just before leaving for Google, e.g. to keep the email being written. */
  onBeforeConnect?: () => void;
  /** Smaller, for use inside a message rather than as the page's main action. */
  compact?: boolean;
};

/**
 * Posts to the connect route, which redirects to Google's consent screen. A plain form, so it works
 * before hydration; the pending label is a progressive enhancement.
 */
export function ConnectButton({ label, returnTo, onBeforeConnect, compact = false }: Props) {
  const [pending, setPending] = useState(false);
  return (
    <form
      action={appRoutes.gmailConnect}
      method="post"
      onSubmit={() => {
        onBeforeConnect?.();
        setPending(true);
      }}
    >
      {returnTo ? <input type="hidden" name="return" value={returnTo} /> : null}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={cn(
          "group inline-flex w-full cursor-pointer items-center justify-center gap-2.5 bg-brand font-semibold text-white transition-[translate,background-color] duration-300 hover:-translate-y-0.5 hover:bg-brand-deep disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none sm:w-auto",
          compact ? "min-h-10 rounded-xl px-4 text-sm" : "min-h-14 rounded-2xl px-7 text-base shadow-cta",
        )}
      >
        {pending ? copy.opening : label}
        <span className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none">
          <ArrowRight size={compact ? 14 : 16} />
        </span>
      </button>
    </form>
  );
}
