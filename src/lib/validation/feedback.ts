import { z } from "zod";
import { feedbackCopy } from "@/content/app/feedback";

/** POST /api/feedback. `from`: the page was opened from the Chrome extension. */
export const feedbackSchema = z.object({
  message: z.string().trim().min(1, feedbackCopy.errors.empty).max(2000, feedbackCopy.errors.tooLong),
  page: z.string().max(200).optional(),
  from: z.enum(["web", "extension"]).optional(),
});

export type FeedbackRequest = z.infer<typeof feedbackSchema>;
