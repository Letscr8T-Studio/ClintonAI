import type { Metadata } from "next";
import { FeedbackList } from "@/components/owner/feedback/FeedbackList";
import { PageHeader } from "@/components/owner/Headings";
import { requireAdmin } from "@/server/auth/admin";
import { listFeedback } from "@/server/feedback/repository";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Feedback" };

/** Everything users sent with "Send feedback", newest first. */
export default async function FeedbackPage() {
  await requireAdmin("view feedback");
  const items = await listFeedback();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  return (
    <>
      <PageHeader eyebrow="What people tell us" title="Feedback" />
      <FeedbackList items={items} now={now} />
    </>
  );
}
