import { NextResponse } from "next/server";
import { forgetEvent, recordEvent } from "@/server/billing/repository";
import { syncCustomer } from "@/server/billing/service";
import { eventCustomerId, verifyBachsSignature } from "@/server/billing/webhook";
import { getBillingEnv } from "@/server/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Events that can change someone's plan. Everything else is acknowledged and ignored. */
const RELEVANT = /^(customer\.subscription\.|invoice\.|checkout\.completed$)/;

// POST /api/webhooks/bachs: Bachs says a subscription or payment changed. Signed (HMAC-SHA256 over
// the raw body), each event handled once, and Bachs is asked for the truth before the plan changes.
export async function POST(request: Request) {
  const env = getBillingEnv();
  if (!env?.webhookSecret) return NextResponse.json({ ok: false, error: "Not configured" }, { status: 503 });

  const raw = await request.text();
  if (!verifyBachsSignature(raw, request.headers, env.webhookSecret))
    return NextResponse.json({ ok: false, error: "Bad signature" }, { status: 401 });

  let event: { id?: unknown; type?: unknown; data?: unknown };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: "Bad JSON" }, { status: 400 });
  }
  const id = typeof event.id === "string" ? event.id : null;
  const type = typeof event.type === "string" ? event.type : "";
  if (!id) return NextResponse.json({ ok: false, error: "No event id" }, { status: 400 });
  if (!RELEVANT.test(type)) return NextResponse.json({ ok: true });

  const customerId = eventCustomerId(event.data);
  try {
    if (!(await recordEvent(id, type))) return NextResponse.json({ ok: true }); // Seen already.
    if (customerId) await syncCustomer(customerId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    // Let Bachs retry: forget the event so the retry is handled.
    await forgetEvent(id).catch(() => {});
    console.error("Bachs webhook failed", type, error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Try again" }, { status: 500 });
  }
}
