import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { limitFor, USAGE_KINDS, type Plan, type UsageKind } from "@/lib/plans";
import type { CurrentUser } from "@/server/auth/user";
import { getPlan, takeUsage, usageSummary } from "./repository";

// Monthly limits, enforced on the server so no browser, extension or script can skip them.

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * Whose month it is: the sign-in email (Google), hashed. Deleting the account and signing up
 * again with the same Google account keeps the same count.
 */
export function accountKey(user: CurrentUser): string {
  return sha256(`usage:${user.email?.trim().toLowerCase() || user.id}`);
}

export type Allowance = { allowed: boolean; used: number; limit: number; plan: Plan };

/**
 * Counts one use of `kind`. `sameAs` makes repeats free (one checked email however many times
 * it's re-checked); without it every call counts. Fails open: a database hiccup must never stop
 * someone sending or checking. Logged so it gets noticed.
 */
export async function takeAllowance(user: CurrentUser, kind: UsageKind, sameAs?: string): Promise<Allowance> {
  let plan: Plan = "free";
  try {
    plan = await getPlan(user.id);
    const limit = limitFor(plan, kind);
    const ref = sha256(`${kind}:${sameAs ?? randomUUID()}`);
    const { allowed, used } = await takeUsage(accountKey(user), kind, ref, limit);
    return { allowed, used, limit, plan };
  } catch (error) {
    console.error("Usage not counted", error instanceof Error ? error.message : error);
    return { allowed: true, used: 0, limit: limitFor(plan, kind), plan };
  }
}

export type UsageReport = { plan: Plan; items: { kind: UsageKind; used: number; limit: number }[] };

/** For Settings: the plan and this month's counts against its limits. */
export async function getUsageReport(user: CurrentUser): Promise<UsageReport> {
  const [plan, counts] = await Promise.all([getPlan(user.id), usageSummary(accountKey(user))]).catch(
    (error: unknown) => {
      // Settings must still open; the counts are only informative.
      console.error("Usage not loaded", error instanceof Error ? error.message : error);
      return ["free" as Plan, {} as Partial<Record<UsageKind, number>>] as const;
    },
  );
  return {
    plan,
    items: USAGE_KINDS.map((kind) => ({ kind, used: counts[kind] ?? 0, limit: limitFor(plan, kind) })),
  };
}
