import { DAY_MS } from "@/lib/time";
import { setPlanSchema } from "@/lib/validation/owner";
import { getAdminAccess, logAdminAccess } from "@/server/auth/admin";
import { fail, ok, parseJson } from "@/server/http";
import { setPlan } from "@/server/owner/plans";

export const dynamic = "force-dynamic";

// POST /api/owner/plan: give someone Pro or Business (a pass), for a number of days or with no
// end, or put them back on Free. Founders only (with their second step); every change is logged.
export async function POST(request: Request) {
  const access = await getAdminAccess();
  if (access.kind !== "ok") return fail("Unauthorized", 401);

  const parsed = await parseJson(request, setPlanSchema);
  if (parsed.response) return parsed.response;
  const { userId, plan, days, note } = parsed.data;

  const free = plan === "free";
  const until = free || days === null ? null : new Date(Date.now() + days * DAY_MS);
  try {
    const found = await setPlan(userId, plan, until, free ? null : note || null);
    if (!found) return fail("That user doesn't exist.", 404);
    await logAdminAccess(access.user.id, `set plan ${plan} for ${userId}`);
    return ok();
  } catch (error) {
    console.error("[api/owner/plan]", error instanceof Error ? error.message : error);
    return fail("Couldn't change the plan. Please try again.", 500);
  }
}
