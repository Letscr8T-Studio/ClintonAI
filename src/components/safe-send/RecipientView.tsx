import type { ReactNode } from "react";
import { ClintonMark } from "@/components/ui/icons";
import { LocalTime } from "@/components/ui/LocalTime";
import { palette } from "@/config/brand";
import { viewCopy as copy } from "@/content/app/safe-send";
import { cn } from "@/lib/cn";
import type { SafeSendViewModel } from "@/types/safe-send";
import { accentScope } from "./accent";
import { Masthead } from "./Masthead";
import { Notice } from "./Notice";
import { SafeSendLetter } from "./SafeSendLetter";

type Props = {
  view: SafeSendViewModel;
  /** Shown above the page (the full preview's "this is a preview" bar). */
  banner?: ReactNode;
  /** Inside Settings: no landmarks or h1 of its own, and no full-screen height. */
  embedded?: boolean;
  /** The link token, so attachments can be opened (the live page only). */
  token?: string;
};

type MessageProps = { view: SafeSendViewModel; embedded: boolean; token?: string };

function Message({ view, embedded, token }: MessageProps) {
  switch (view.kind) {
    case "readable":
      return <SafeSendLetter view={view} embedded={embedded} token={token} />;
    case "withdrawn":
      return (
        <Notice
          title={copy.withdrawnTitle}
          sender={{ name: view.senderName, email: view.senderEmail }}
          embedded={embedded}
        >
          {copy.withdrawnBy(view.senderName)} <LocalTime iso={view.withdrawnAt} />. {copy.withdrawnHelp}
        </Notice>
      );
    case "expired":
      return (
        <Notice
          title={copy.expiredTitle}
          sender={{ name: view.senderName, email: view.senderEmail }}
          embedded={embedded}
        >
          {copy.expiredBody}
        </Notice>
      );
    case "unreadable":
      return (
        <Notice title={copy.expiredTitle} embedded={embedded}>
          {copy.unreadable}
        </Notice>
      );
    default:
      return (
        <Notice title={copy.notFoundTitle} embedded={embedded}>
          {copy.notFoundBody}
        </Notice>
      );
  }
}

/**
 * What a Safe Send link shows: the sender's letterhead, then the message as a letter on a sheet
 * that overlaps it, or why it can no longer be read. The badge, the real sender address and the
 * Clinton AI footer stay whatever the brand.
 */
export function RecipientView({ view, banner, embedded = false, token }: Props) {
  const brand = "brand" in view ? view.brand : null;
  const scope = accentScope(brand);
  const Main = embedded ? "div" : "main";
  const Footer = embedded ? "div" : "footer";
  return (
    <div className={cn(scope.className, "bg-paper", !embedded && "min-h-dvh")} style={scope.style}>
      {banner}
      <Masthead
        brand={brand}
        senderName={"senderName" in view ? view.senderName : undefined}
        embedded={embedded}
      />
      <div className="relative mx-auto -mt-20 max-w-[780px] px-4 pb-10 sm:-mt-24">
        <Main id={embedded ? undefined : "main"}>
          <Message view={view} embedded={embedded} token={token} />
        </Main>
        <Footer className="flex flex-col items-center gap-2 pt-10 text-center text-[13px] text-muted">
          <a
            href="https://tryclinton.com"
            className="inline-flex items-center gap-2 text-muted no-underline hover:text-ink"
          >
            {copy.deliveredBy}
            <span
              aria-hidden="true"
              className="inline-flex size-5 items-center justify-center rounded-md bg-brand"
            >
              <ClintonMark size={13} color={palette.white} />
            </span>
            <span className="font-semibold text-ink">Clinton AI</span>
          </a>
          <p className="m-0 max-w-[380px]">
            {copy.pitch}{" "}
            <a href="https://tryclinton.com/?ref=safe-send" className="font-semibold text-brand-ink">
              {copy.pitchLink} &rarr;
            </a>
          </p>
        </Footer>
      </div>
    </div>
  );
}
