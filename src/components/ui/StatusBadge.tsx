import { cn } from "@/lib/cn";
import type { PillarStatus } from "@/content/types";
import { Chip } from "./Chip";

const LABELS: Record<PillarStatus, string> = { live: "Live now", partly: "Live now", soon: "Coming soon" };

/** "Live now" or "Coming soon". A partly-live area also says "Live now"; its card marks the features still to come. */
export function StatusBadge({ status, dark = false }: { status: PillarStatus; dark?: boolean }) {
  if (status === "live" || status === "partly") {
    return (
      <Chip tone="brand" dot className="self-start text-[11.5px]">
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
