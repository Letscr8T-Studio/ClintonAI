import { PaperclipIcon } from "@/components/ui/app-icons";
import { Chip } from "@/components/ui/Chip";
import { badgeCopy as copy } from "@/content/app/outbox";
import type { OutboxEmail } from "@/types/emails";

/**
 * Small facts about an email, beside its subject: files attached and Send later.
 */
export function EmailBadges({ email }: { email: OutboxEmail }) {
  if (!email.attachments.length && !email.scheduled) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      {email.attachments.length ? (
        <span className="inline-flex items-center gap-1 text-xs text-muted">
          <PaperclipIcon size={13} />
          {copy.files(email.attachments.length)}
        </span>
      ) : null}
      {email.scheduled && email.status === "held" ? (
        <Chip size="xs" tone="outline">
          {copy.scheduled}
        </Chip>
      ) : null}
    </span>
  );
}
