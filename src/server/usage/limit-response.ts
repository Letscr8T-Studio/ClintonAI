import "server-only";
import { NextResponse } from "next/server";
import { getBillingEnv } from "@/server/env";

/** Paid plans can be bought right now (Bachs is set up), so a limit can offer "Upgrade to Pro". */
export const canUpgrade = () => getBillingEnv() !== null;

/** 402 for a monthly limit, saying whether the app should offer "Upgrade to Pro". */
export function limitReached(error: string) {
  return NextResponse.json({ ok: false, error, upgrade: canUpgrade() }, { status: 402 });
}
