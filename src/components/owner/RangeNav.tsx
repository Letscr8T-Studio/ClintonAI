import Link from "next/link";
import { cn } from "@/lib/cn";
import { RANGES, type Range } from "@/lib/range";

/** The 7 / 30 / 90 day switcher above the Overview charts. One range for the whole page. */
type Props = { range: Range; label?: string; path?: string };

export function RangeNav({ range, label = "Chart range", path = "/owner/dashboard" }: Props) {
  return (
    <nav
      aria-label={label}
      className="inline-flex rounded-xl border border-line-strong bg-paper p-1 text-sm font-semibold"
    >
      {RANGES.map((r) => (
        <Link
          key={r}
          href={`${path}?range=${r}`}
          scroll={false}
          aria-current={r === range ? "true" : undefined}
          className={cn(
            "rounded-lg px-3 py-1 transition",
            r === range ? "bg-white text-brand shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          {r}d<span className="sr-only"> range</span>
        </Link>
      ))}
    </nav>
  );
}
