import { initialsOf } from "@/lib/initials";

/** The sender's initials in a round tile of the page's primary colour. */
export function SenderAvatar({ name, size = "size-12" }: { name: string; size?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${size} inline-flex shrink-0 items-center justify-center rounded-full bg-(--accent) font-display text-[15px] font-bold text-white ring-2 ring-(--accent-2) ring-offset-2 ring-offset-surface`}
    >
      {initialsOf(name)}
    </span>
  );
}
