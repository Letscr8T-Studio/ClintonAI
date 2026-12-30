import { NextResponse } from "next/server";
import { feedbackCopy } from "@/content/app/feedback";
import { viaOf } from "@/lib/extension-origin";
import { feedbackSchema } from "@/lib/validation/feedback";
import { getCurrentUser } from "@/server/auth/user";
import { saveFeedback } from "@/server/feedback/repository";
import { fail, parseJson } from "@/server/http";
import { createRateLimiter } from "@/server/rate-limit";

/** 5 messages per user every 10 minutes. */
const limiter = createRateLimiter({ name: "feedback", max: 5, windowMs: 10 * 60_000 });

// POST /api/feedback: a signed-in user tells the founders what's broken or missing.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  if (await limiter.take(user.id)) return fail(feedbackCopy.errors.rateLimited, 429);

  const parsed = await parseJson(request, feedbackSchema);
  if (parsed.response) return parsed.response;
  const { message, page, from } = parsed.data;
  try {
    await saveFeedback({
      userId: user.id,
      message,
      page: page ?? null,
      via: from === "extension" || viaOf(request) === "extension" ? "extension" : "web",
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Feedback not saved", error instanceof Error ? error.message : error);
    return fail(feedbackCopy.errors.failed, 500);
  }
}
