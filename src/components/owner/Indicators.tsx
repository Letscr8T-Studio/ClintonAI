import { cn } from "@/lib/cn";
import { formatChange } from "./format";

/** "↑ 25% vs yesterday" style change badge. */
export function Delta({ cur, prev, label }: { cur: number; prev: number; label: string }) {
  const change = formatChange(cur, prev);
  if (!change) return <span className="text-xs text-subtle">No change {label}</span>;
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-xs text-subtle">
      <span
        className={cn(
          "inline-flex items-center rounded-full px-1.5 py-0.5 font-semibold",
          change.up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
        )}
      >
        <span aria-hidden="true">{change.up ? "↑" : "↓"}</span>
        <span className="sr-only">{change.up ? "Up" : "Down"}</span> {change.text}
      </span>
      {label}
    </span>
  );
}
