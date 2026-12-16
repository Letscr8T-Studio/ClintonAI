import { cn } from "@/lib/cn";
import { card } from "../styles";

type Props = { label: string; value: string | number; note?: string; tone?: "default" | "warn" };

/** One headline number with a line of context. */
export function Kpi({ label, value, note, tone = "default" }: Props) {
  return (
    <div className={cn(card, "p-4 sm:p-5", tone === "warn" && "border-amber-line bg-amber-bg")}>
      <p className={cn("m-0 text-xs font-medium", tone === "warn" ? "text-amber-ink" : "text-muted")}>
        {label}
      </p>
      <p className="m-0 mt-1 font-display text-3xl font-bold tracking-tight tabular-nums">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      {note ? <p className="m-0 mt-2 text-xs text-subtle">{note}</p> : null}
    </div>
  );
}
