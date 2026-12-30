import { NextResponse } from "next/server";
import { unsubscribe } from "@/server/lifecycle/repository";
import { verifyUnsubscribe } from "@/server/lifecycle/unsubscribe";

// POST /api/unsubscribe?u=…&t=…: stops welcome and tip emails. Inboxes call it directly for
// one-click unsubscribe (RFC 8058); the /unsubscribe page posts its form here, then shows "Done".
export async function POST(request: Request) {
  const url = new URL(request.url);
  const userId = verifyUnsubscribe(url.searchParams.get("u"), url.searchParams.get("t"));
  const fromPage = url.searchParams.get("page") === "1";
  if (!userId) {
    return fromPage
      ? NextResponse.redirect(new URL("/unsubscribe?invalid=1", url), 303)
      : NextResponse.json({ ok: false, error: "Invalid link" }, { status: 400 });
  }
  try {
    await unsubscribe(userId);
  } catch (error) {
    console.error("Unsubscribe failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Try again" }, { status: 500 });
  }
  return fromPage
    ? NextResponse.redirect(new URL("/unsubscribe?done=1", url), 303)
    : NextResponse.json({ ok: true });
}
