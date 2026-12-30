import { NextResponse } from "next/server";
import { panelCopy } from "@/content/app/compose";
import { usageCopy } from "@/content/app/usage";
import { checkRefSource, formatReset } from "@/lib/plans";
import { checkRequestSchema } from "@/lib/validation/compose";
import { runCheck } from "@/server/ai/check";
import { getCheckModel } from "@/server/ai/model";
import { recordCheck } from "@/server/ai/repository";
import { getCurrentUser } from "@/server/auth/user";
import { fail, parseJson } from "@/server/http";
import { createRateLimiter } from "@/server/rate-limit";
import { canUpgrade } from "@/server/usage/limit-response";
import { takeAllowance } from "@/server/usage/service";

/** 30 checks per user per minute. */
const limiter = createRateLimiter({ name: "check", max: 30, windowMs: 60_000 });

// POST /api/check: the pre-send AI check. Advises only (trust rule 4); the text is not stored (rule 6).
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  if (await limiter.take(user.id)) return fail(panelCopy.rateLimited, 429);

  const parsed = await parseJson(request, checkRequestSchema);
  if (parsed.response) return parsed.response;

  const { timeZone, ...draft } = parsed.data;
  // Over the month's AI checks, the built-in rules still run (they're free and unlimited).
  const model = getCheckModel();
  const allowance = model ? await takeAllowance(user, "check", checkRefSource(draft.to)) : null;
  const overLimit = allowance !== null && !allowance.allowed;
  const result = await runCheck(draft, overLimit ? null : model, new Date(), timeZone);
  const checkId = await recordCheck({
    userId: user.id,
    findingTypes: result.findings.map((f) => f.type),
    model: result.modelUsed ? result.modelName : null,
    latencyMs: result.latencyMs,
  }).catch((error: unknown) => {
    console.error("Check not recorded", error instanceof Error ? error.message : error);
    return null;
  });

  const notice = overLimit ? usageCopy.checkLimit(allowance.limit, formatReset()) : null;
  return NextResponse.json({
    ok: true,
    findings: result.findings,
    modelUsed: result.modelUsed,
    checkId,
    notice,
    ...(notice ? { upgrade: canUpgrade() } : {}),
  });
}
