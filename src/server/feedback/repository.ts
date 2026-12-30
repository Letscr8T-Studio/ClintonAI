import "server-only";
import type { FeedbackItem } from "@/types/feedback";
import { getSupabaseAdmin } from "@/server/supabase";

// Feedback from users (POST /api/feedback) and the founders console's list of it. Service role:
// users have no grant on the table.

export async function saveFeedback(row: {
  userId: string;
  message: string;
  page: string | null;
  via: "web" | "extension";
}): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("feedback")
    .insert({ user_id: row.userId, message: row.message, page: row.page, via: row.via });
  if (error) throw new Error(`Could not save feedback: ${error.message}`);
}

/** Newest first, with who sent it. Founders console only (after requireAdmin). */
export async function listFeedback(limit = 200): Promise<FeedbackItem[]> {
  const { data, error } = await getSupabaseAdmin().rpc("owner_feedback", { p_limit: limit });
  if (error) throw new Error(`Could not load feedback: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    at: r.at,
    userId: r.user_id,
    email: r.email,
    name: r.name,
    message: r.message,
    page: r.page,
    via: r.via,
  }));
}
