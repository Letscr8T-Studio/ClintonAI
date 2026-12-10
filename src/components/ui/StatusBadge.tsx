import { cn } from "@/lib/cn";
import type { PillarStatus } from "@/content/types";
import { Chip } from "./Chip";

const LABELS: Record<PillarStatus, string> = { live: "Live now", partly: "Partly live", soon: "Coming soon" };

/** "Live now" / "Partly live" / "Coming soon". Keep claims honest: only what users can use today is live. */
export function StatusBadge({ status, dark = false }: { status: PillarStatus; dark?: boolean }) {
  if (status === "live" || status === "partly") {
    return (
      <Chip tone={status === "live" ? "brand" : "tint"} dot className="self-start text-[11.5px]">
        {LABELS[status]}
      </Chip>
    );
  }
  return (
    <Chip
      tone="outline"
      dot
      className={cn("self-start text-[11.5px]", dark && "border-white/25 text-navy-text")}
    >
      {LABELS.soon}
    </Chip>
  );
}
