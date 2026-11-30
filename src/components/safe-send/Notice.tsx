import type { ReactNode } from "react";
import { LockIcon } from "@/components/ui/app-icons";
import { viewCopy as copy } from "@/content/app/safe-send";
import { SenderAvatar } from "./SenderAvatar";

type Props = {
  title: string;
  sender?: { name: string; email: string };
  embedded?: boolean;
  children: ReactNode;
};

/** Why the message can't be read, on the same sheet as a letter. Says who sent it where we know (trust rule 2). */
export function Notice({ title, sender, embedded = false, children }: Props) {
  const Title = embedded ? "p" : "h1";
  return (
    <section className="cl-rise rounded-[28px] border border-line bg-surface px-6 py-12 text-center shadow-mock sm:px-14 sm:py-16">
      <span
        aria-hidden="true"
        className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-paper text-(--accent-ink) ring-1 ring-line"
      >
        <LockIcon size={24} />
      </span>
      <Title className="mt-6 mb-0 font-display text-[clamp(24px,3vw,32px)] font-bold tracking-tight text-ink">
        {title}
      </Title>
      <p className="mx-auto mt-3 mb-0 max-w-[440px] leading-relaxed text-muted">{children}</p>
      {sender ? (
        <p className="mx-auto mt-8 mb-0 inline-flex max-w-full items-center gap-3 rounded-full bg-paper py-2 pr-5 pl-2 text-left text-[14px]">
          <SenderAvatar name={sender.name} size="size-9" />
          <span className="min-w-0 break-words text-muted">
            {copy.from} <span className="font-semibold text-ink">{sender.name}</span> · {sender.email}
          </span>
        </p>
      ) : null}
    </section>
  );
}
