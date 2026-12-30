import { deleteUserCopy } from "@/content/owner";
import { deleteUserSchema } from "@/lib/validation/owner";
import { getAdminAccess, logAdminAccess } from "@/server/auth/admin";
import { fail, ok, parseJson } from "@/server/http";
import { deleteAppUser } from "@/server/owner/delete-user";

export const dynamic = "force-dynamic";

const { errors } = deleteUserCopy;

// POST /api/owner/delete-user: delete someone's account and everything in it. Founders only
// (with their second step); never a founder's own account; every deletion is logged.
export async function POST(request: Request) {
  const access = await getAdminAccess();
  if (access.kind !== "ok") return fail("Unauthorized", 401);

  const parsed = await parseJson(request, deleteUserSchema);
  if (parsed.response) return parsed.response;
  const { userId } = parsed.data;
  try {
    const outcome = await deleteAppUser(userId);
    if (outcome === "not_found") return fail(errors.notFound, 404);
    if (outcome === "admin") return fail(errors.admin, 403);
    if (outcome === "paying") return fail(errors.paying, 409);
    await logAdminAccess(access.user.id, `deleted user ${userId}`);
    return ok();
  } catch (error) {
    console.error("[api/owner/delete-user]", error instanceof Error ? error.message : error);
    return fail(errors.failed, 500);
  }
}
