import type { Metadata } from "next";
import { FeedbackForm } from "@/components/app/FeedbackForm";
import { feedbackCopy as copy } from "@/content/app/feedback";
import { requireProfile } from "@/server/auth/user";

export const metadata: Metadata = { title: "Feedback" };

type Props = { searchParams: Promise<{ from?: string; page?: string }> };

/** "Send feedback", from the account menu or the Chrome extension's popup. */
export default async function FeedbackPage({ searchParams }: Props) {
  await requireProfile();
  const { from, page } = await searchParams;
  return (
    <div className="flex max-w-[640px] flex-col gap-6">
      <header className="cl-rise">
        <h1 className="m-0 font-display text-[clamp(32px,4vw,44px)] font-bold tracking-[-0.04em]">
          {copy.title}
        </h1>
        <p className="mt-2 mb-0 text-muted">{copy.body}</p>
      </header>
      <FeedbackForm
        from={from === "extension" ? "extension" : "web"}
        page={typeof page === "string" && page.startsWith("/") ? page.slice(0, 200) : null}
      />
    </div>
  );
}
