import { NextResponse } from "next/server";
import { viewCopy } from "@/content/app/safe-send";
import { safeSendFileSchema } from "@/lib/validation/safe-send";
import { clientIp, fail, parseJson } from "@/server/http";
import { createRateLimiter } from "@/server/rate-limit";
import { fileByToken } from "@/server/safe-send/download";

/** Same pace as opening links: 60 per visitor per minute. */
const limiter = createRateLimiter({ name: "safe-send-file", max: 60, windowMs: 60_000 });

// POST /api/safe-send/file: public, like the page. Whoever holds the link gets a one-minute link
// to one encrypted attachment and its key, until the message is withdrawn or expires.
export async function POST(request: Request) {
  if (await limiter.take(clientIp(request.headers))) return fail(viewCopy.files.unavailable, 429);
  const parsed = await parseJson(request, safeSendFileSchema);
  if (parsed.response) return parsed.response;
  try {
    const ticket = await fileByToken(parsed.data.token, parsed.data.index);
    if (!ticket) return fail(viewCopy.files.unavailable, 404);
    return NextResponse.json(
      { ok: true, ...ticket },
      { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } },
    );
  } catch (error) {
    console.error("Safe Send file not opened", error instanceof Error ? error.message : error);
    return fail(viewCopy.files.failed, 500);
  }
}
