import "server-only";
import { NextResponse } from "next/server";
import { billingCopy } from "@/content/app/billing";
import { getCurrentUser, type CurrentUser } from "@/server/auth/user";
import { fail } from "@/server/http";
import { createRateLimiter } from "@/server/rate-limit";
import { BillingError } from "./service";

// Shared by the three billing routes: signed in, 10 tries a minute, and plain answers.

const limiter = createRateLimiter({ name: "billing", max: 10, windowMs: 60_000 });

export async function billingRoute(
  action: (user: CurrentUser) => Promise<string | void>,
): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  if (await limiter.take(user.id)) return fail(billingCopy.errors.rateLimited, 429);
  try {
    const url = await action(user);
    return NextResponse.json(url ? { ok: true, url } : { ok: true });
  } catch (error) {
    if (error instanceof BillingError) {
      const status = error.reason === "unavailable" ? 503 : 409;
      return fail(billingCopy.errors[error.reason], status);
    }
    console.error("Billing failed", error instanceof Error ? error.message : error);
    return fail(billingCopy.errors.failed, 502);
  }
}
