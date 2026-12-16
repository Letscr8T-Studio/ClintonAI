"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { billingCopy as copy } from "@/content/app/billing";
import type { PlanStatus } from "@/lib/plan-status";

type Busy = null | "checkout" | "portal" | "cancel";

async function post(path: string): Promise<{ ok: boolean; url?: string; error?: string }> {
  const res = await fetch(path, { method: "POST" });
  return (await res.json().catch(() => ({ ok: false }))) as { ok: boolean; url?: string; error?: string };
}

/** Upgrade (Free or a pass with an end), or Manage billing and Cancel (paid). Bachs does the paying. */
export function BillingActions({ status }: { status: PlanStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Busy>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go(kind: Exclude<Busy, null>, path: string) {
    setBusy(kind);
    setError(null);
    const json = await post(path).catch(() => ({ ok: false, error: copy.errors.failed }) as const);
    if (json.ok && "url" in json && json.url) {
      window.location.assign(json.url);
      return; // Leaving for Bachs: keep the button busy.
    }
    setBusy(null);
    if (!json.ok) setError(("error" in json && json.error) || copy.errors.failed);
    else {
      setConfirming(false);
      router.refresh();
    }
  }

  const canUpgrade = status.source === "free" || (status.source === "pass" && status.passUntil !== null);
  return (
    <div className="flex flex-col gap-3">
      {status.source === "paid" ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={busy !== null}
            onClick={() => go("portal", "/api/billing/portal")}
          >
            {busy === "portal" ? copy.openingPortal : copy.manage}
          </Button>
          {status.renewsOn && !confirming ? (
            <button
              type="button"
              className="min-h-10 cursor-pointer border-0 bg-transparent px-2 text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline disabled:cursor-default disabled:opacity-60"
              disabled={busy !== null}
              onClick={() => setConfirming(true)}
            >
              {copy.cancel}
            </button>
          ) : null}
        </div>
      ) : canUpgrade ? (
        <div className="flex flex-col gap-2">
          <Button disabled={busy !== null} onClick={() => go("checkout", "/api/billing/checkout")}>
            {busy === "checkout" ? copy.opening : copy.upgrade}
          </Button>
          <p className="m-0 text-[13px] text-muted">{copy.upgradeNote}</p>
        </div>
      ) : null}
      {confirming ? (
        <div role="group" aria-label={copy.cancel} className="flex flex-col gap-2 rounded-2xl bg-paper p-3.5">
          <p className="m-0 text-sm text-body">{copy.cancelConfirm}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={busy !== null}
              onClick={() => go("cancel", "/api/billing/cancel")}
            >
              {busy === "cancel" ? copy.cancelling : copy.cancelYes}
            </Button>
            <button
              type="button"
              className="min-h-10 cursor-pointer border-0 bg-transparent px-2 text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline disabled:cursor-default disabled:opacity-60"
              disabled={busy !== null}
              onClick={() => setConfirming(false)}
            >
              {copy.cancelNo}
            </button>
          </div>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="m-0 text-[13px] font-medium text-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
