import { findingLabels, panelCopy as copy } from "@/content/app/compose";
import type { Finding } from "@/lib/check/types";
import { cn } from "@/lib/cn";

type Props = {
  finding: Finding;
  index: number;
  onFix: () => void;
  onIgnore: () => void;
  /** Smaller, for the extension's panel inside Gmail's compose window. */
  compact?: boolean;
};

const action = "inline-flex cursor-pointer items-center rounded-full font-semibold transition-colors";
const actionSize = (compact: boolean) => (compact ? "min-h-7 px-3 text-xs" : "min-h-8 px-3.5 text-[13px]");

/**
 * Before → after for a suggested fix; or, for an empty field, just the suggestion.
 * Nothing changes until the user taps Fix it.
 */
export function Change({ from, to, compact = false }: { from?: string; to: string; compact?: boolean }) {
  return (
    <p
      className={cn(
        "mb-0 rounded-xl border border-line bg-surface leading-relaxed",
        compact ? "mt-2 px-2.5 py-1.5 text-xs" : "mt-3 px-3 py-2.5 text-[13px]",
      )}
    >
      {from ? (
        <>
          <span className="sr-only">{copy.replace} </span>
          <del className="text-muted decoration-danger/50">{from}</del>
          <span aria-hidden="true" className="mx-1.5 text-muted">
            →
          </span>
          <span className="sr-only"> {copy.with} </span>
        </>
      ) : (
        <span className="mr-1.5 text-muted">{copy.suggested}</span>
      )}
      <ins className="rounded bg-brand-tint px-1 py-0.5 text-brand-ink no-underline">{to}</ins>
    </p>
  );
}

/**
 * One thing Clinton caught. With a suggestion: a before/after and Fix it (applies it). Without:
 * Show me (jumps to the words). Either way, Ignore. The user always decides (trust rule 4).
 */
export function FindingItem({ finding, index, onFix, onIgnore, compact = false }: Props) {
  const quote = finding.excerpt && finding.type !== "sensitive_data" ? finding.excerpt : null;
  const fixable = Boolean(finding.suggestion);
  return (
    <li
      className={cn(
        "cl-slide border border-line bg-paper",
        compact ? "rounded-xl px-3 py-2.5" : "rounded-2xl px-4 py-3.5",
      )}
      style={{ animationDelay: `${index * 90}ms` }}
    >
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-amber-bg px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-amber-ink uppercase">
          {findingLabels[finding.type]}
        </span>
        {finding.source === "model" ? (
          <span className="font-mono text-[10px] tracking-wider text-muted uppercase">AI</span>
        ) : null}
      </div>
      <p className={cn("mb-0 leading-snug text-ink", compact ? "mt-1.5 text-[13px]" : "mt-2 text-[14px]")}>
        {finding.message}
      </p>
      {fixable ? <Change from={finding.excerpt} to={finding.suggestion!} compact={compact} /> : null}
      <div className={cn("flex items-center gap-2", compact ? "mt-2" : "mt-3")}>
        <p className="m-0 min-w-0 flex-1 truncate text-[12px] text-body">
          {quote && !fixable ? <span className="rounded bg-highlight px-1 py-0.5">{quote}</span> : null}
        </p>
        <button
          type="button"
          onClick={onFix}
          className={cn(action, actionSize(compact), "bg-night text-white hover:bg-brand-deep")}
        >
          {fixable ? copy.fix : copy.show}
        </button>
        <button
          type="button"
          onClick={onIgnore}
          className={cn(action, actionSize(compact), "border border-line-strong text-body hover:bg-paper")}
        >
          {copy.ignore}
        </button>
      </div>
    </li>
  );
}
