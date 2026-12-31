"use client";

import { useState } from "react";

export type SendDefaults = { delaySeconds: number };

/**
 * How this one email goes out: its Smart Delay, Safe Send (off by default, trust rule 3) and
 * Send later. Reset for every new email.
 */
export function useSendOptions(defaults: SendDefaults) {
  const [delaySeconds, setDelaySeconds] = useState(defaults.delaySeconds);
  const [safeSend, setSafeSend] = useState(false);
  const [sendAt, setSendAt] = useState<Date | null>(null);

  const reset = (next: { safeSend?: boolean } = {}) => {
    setDelaySeconds(defaults.delaySeconds);
    setSafeSend(next.safeSend ?? false);
    setSendAt(null);
  };

  return {
    delaySeconds,
    setDelaySeconds,
    safeSend,
    setSafeSend,
    sendAt,
    setSendAt,
    reset,
  };
}

export type SendOptions = ReturnType<typeof useSendOptions>;
