import { useEffect, useRef, type ReactNode } from "react";
import { FindingItem } from "@/components/app/compose/FindingItem";
import { panelCopy } from "@/content/app/compose";
import { composeBarCopy as copy } from "@/content/extension";
import { extensionSendCopy } from "@/content/extension-send";
import type { Finding } from "@/lib/check/types";
import { ROOMY, usePanelBox } from "./panelBox";
import { UpgradeLink } from "./UpgradeLink";

type CheckPanelProps = {
  id: string;
  /** The compose window: the panel stays inside it. */
  bounds: Element;
  findings: Finding[];
  notice: string | null;
  /** The notice is a monthly limit Pro lifts. */
  upgrade?: boolean;
  /** The check has run on this version of the email. */
  checked: boolean;
  onFix: (finding: Finding) => void;
  onIgnore: (finding: Finding) => void;
  onClose: () => void;
  /** The send section, under the findings. */
  children: ReactNode;
};

/**
 * Clinton AI's panel above the compose bar: what it caught (the same cards as Compose on the web:
 * Fix it or Show me, and Ignore), then how to send. Advice only: Gmail's Send keeps working.
 */
export function CheckPanel({
  id,
  bounds,
  findings,
  notice,
  upgrade = false,
  checked,
  onFix,
  onIgnore,
  onClose,
  children,
}: CheckPanelProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const ref = useRef<HTMLElement>(null);
  const box = usePanelBox(ref, bounds);
  // Plenty of room: the findings scroll and the send options stay in view. Little room: it all scrolls.
  const roomy = box.maxHeight >= ROOMY;
  const send = <div className="shrink-0 border-t border-line px-3 pt-3 pb-3">{children}</div>;

  return (
    <section
      ref={ref}
      id={id}
      aria-label={copy.panelLabel}
      style={{ maxHeight: box.maxHeight, width: box.width, left: box.left }}
      className="absolute bottom-10 z-10 flex flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface text-ink shadow-card"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-2">
        <h2 className="m-0 font-display text-[14px] font-bold">
          {findings.length ? panelCopy.caught(findings.length) : extensionSendCopy.heading}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-full px-2 py-1 text-xs text-muted hover:bg-paper"
        >
          {panelCopy.close}
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <div className="flex flex-col gap-2 px-3 py-2.5">
          {notice ? (
            <div className="m-0 rounded-xl bg-amber-bg px-3 py-2 text-xs text-amber-ink">
              <p className="m-0">{notice}</p>
              {upgrade ? <UpgradeLink /> : null}
            </div>
          ) : null}
          {findings.length ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {findings.map((finding, i) => (
                <FindingItem
                  key={finding.id}
                  finding={finding}
                  index={i}
                  compact
                  onFix={() => onFix(finding)}
                  onIgnore={() => onIgnore(finding)}
                />
              ))}
            </ul>
          ) : checked ? (
            <p className="m-0 text-[13px] text-body">{extensionSendCopy.allGood}</p>
          ) : null}
        </div>
        {roomy ? null : send}
      </div>
      {roomy ? send : null}
    </section>
  );
}
