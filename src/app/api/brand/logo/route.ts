import { NextResponse } from "next/server";
import { brandCopy as copy } from "@/content/app/brand";
import { LOGO_MAX_BYTES } from "@/lib/brand";
import { getCurrentUser } from "@/server/auth/user";
import { removeLogo, replaceLogo } from "@/server/brand/logo";
import { fail, ok } from "@/server/http";
import { createRateLimiter } from "@/server/rate-limit";

/** 20 logo changes per user per minute. */
const limiter = createRateLimiter({ name: "brand-logo", max: 20, windowMs: 60_000 });

// POST /api/brand/logo: multipart form with one "logo" file (PNG, JPEG or WebP, up to 1 MB).
// Answers { ok: true, url } with the address the page will load it from.
// DELETE: back to no logo.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  if (await limiter.take(user.id)) return fail(copy.logo.rateLimited, 429);
  // Refuse big bodies before reading them (the form adds a little overhead to the file).
  if (Number(request.headers.get("content-length") ?? 0) > LOGO_MAX_BYTES + 64 * 1024)
    return fail(copy.logo.tooBig, 413);

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("logo");
  } catch {
    return fail(copy.logo.failed, 400);
  }
  if (!(file instanceof File)) return fail(copy.logo.badType, 400);

  try {
    const result = await replaceLogo(user.id, new Uint8Array(await file.arrayBuffer()));
    if (!result.ok) return fail(result.reason === "too_big" ? copy.logo.tooBig : copy.logo.badType, 400);
    return NextResponse.json({ ok: true, url: result.url });
  } catch (error) {
    console.error("Logo not saved", error instanceof Error ? error.message : error);
    return fail(copy.logo.failed, 500);
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  try {
    await removeLogo(user.id);
    return ok();
  } catch (error) {
    console.error("Logo not removed", error instanceof Error ? error.message : error);
    return fail(copy.logo.failed, 500);
  }
}
