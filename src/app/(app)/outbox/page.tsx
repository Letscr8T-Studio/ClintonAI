import type { Metadata } from "next";
import { OutboxView } from "@/components/app/outbox/OutboxView";
import { listAccounts } from "@/server/accounts/repository";
import { requireUser } from "@/server/auth/user";
import { listOutbox } from "@/server/emails/outbox-repository";
import { attachRetryable } from "@/server/emails/retry";
import { attachSafeSend } from "@/server/safe-send/service";

export const metadata: Metadata = { title: "Outbox" };

export default async function OutboxPage() {
  const user = await requireUser();
  const [emails, accounts] = await Promise.all([
    listOutbox()
      .then(attachSafeSend)
      .then((list) => attachRetryable(user, list)),
    listAccounts(),
  ]);
  const gmailConnected = accounts.some((a) => a.status === "active");
  return <OutboxView emails={emails} gmailConnected={gmailConnected} />;
}
