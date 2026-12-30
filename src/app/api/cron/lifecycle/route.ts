import { NextResponse } from "next/server";
import { getCronSecret } from "@/server/env";
import { fail } from "@/server/http";
import { runLifecycle } from "@/server/lifecycle/service";
import { safeEqual } from "@/server/secure-compare";

// Called by pg_cron every 10 minutes with the shared secret: sends due welcome and nudge emails.
// Not a user route: no session; the secret is the only way in.
export const maxDuration = 60;

export async function POST(request: Request) {
  const secret = getCronSecret();
  const sent = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || !safeEqual(sent, secret)) return fail("Unauthorized", 401);
  try {
    return NextResponse.json({ ok: true, ...(await runLifecycle()) });
  } catch (error) {
    console.error("Lifecycle run failed", error instanceof Error ? error.message : error);
    return fail("Lifecycle run failed", 500);
  }
}
