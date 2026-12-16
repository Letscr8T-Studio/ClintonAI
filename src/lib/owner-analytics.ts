import type { Range } from "@/lib/range";
import type { AppUser, DailyRow } from "@/types/owner-users";
import { series, type Series } from "./owner-app";

// Founders console → Analytics: daily charts, the step-by-step funnel and feature use. Pure.

export type Step = { key: string; label: string; count: number; ofPrev: number; ofAll: number };
export type Adoption = { key: string; label: string; count: number; of: number };

export type Analytics = {
  charts: { signups: Series; active: Series; sent: Series; checks: Series; safeSends: Series };
  /** Share of emails sent in the range that were written in Gmail through the extension. */
  extensionShare: number;
  steps: Step[];
  /** Median hours from sign-up to connecting Gmail, and to the first email sent. */
  medianHours: { gmail: number | null; firstSend: number | null };
  adoption: Adoption[];
};

const pct = (part: number, whole: number) => (whole ? Math.round((100 * part) / whole) : 0);

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

const hoursBetween = (from: string, to: string | null) =>
  to === null ? null : Math.max(0, (Date.parse(to) - Date.parse(from)) / 3_600_000);

function funnel(users: AppUser[]): Step[] {
  const raw: [string, string, (u: AppUser) => boolean][] = [
    ["signed_up", "Signed up", () => true],
    ["gmail", "Connected Gmail", (u) => u.gmail !== null],
    ["sent", "Sent a first email", (u) => u.emailsSent > 0],
    ["second", "Sent a second", (u) => u.emailsSent > 1],
    ["regular", "Sent 5 or more", (u) => u.emailsSent >= 5],
  ];
  let prev = users.length;
  return raw.map(([key, label, test]) => {
    const count = users.filter(test).length;
    const step = { key, label, count, ofPrev: pct(count, prev), ofAll: pct(count, users.length) };
    prev = count;
    return step;
  });
}

function adoption(users: AppUser[]): Adoption[] {
  const senders = users.filter((u) => u.emailsSent > 0);
  const of = senders.length;
  const count = (test: (u: AppUser) => boolean) => senders.filter(test).length;
  return [
    { key: "extension", label: "Sent from Gmail (extension)", count: count((u) => u.viaExtension > 0), of },
    { key: "safe_send", label: "Used Safe Send", count: count((u) => u.safeSends > 0), of },
    { key: "send_later", label: "Used Send later", count: count((u) => u.scheduled > 0), of },
    { key: "tracking", label: "Turned on open tracking", count: count((u) => u.tracked > 0), of },
    { key: "cancelled", label: "Cancelled an email in time", count: count((u) => u.emailsCancelled > 0), of },
    { key: "signature", label: "Added a signature", count: count((u) => u.hasSignature), of },
    { key: "brand", label: "Branded their Safe Send page", count: count((u) => u.hasBrand), of },
  ];
}

export function buildAnalytics(daily: DailyRow[], users: AppUser[], range: Range, now: number): Analytics {
  const map = (pick: (d: DailyRow) => number) => new Map(daily.map((d) => [d.day, pick(d)]));
  const sent = series(
    map((d) => d.sent),
    range,
    now,
  );
  const viaExt = series(
    map((d) => d.viaExtension),
    range,
    now,
  );
  return {
    charts: {
      signups: series(
        map((d) => d.signups),
        range,
        now,
      ),
      active: series(
        map((d) => d.activeUsers),
        range,
        now,
      ),
      sent,
      checks: series(
        map((d) => d.checks),
        range,
        now,
      ),
      safeSends: series(
        map((d) => d.safeSends),
        range,
        now,
      ),
    },
    extensionShare: pct(viaExt.total, sent.total),
    steps: funnel(users),
    medianHours: {
      gmail: median(users.flatMap((u) => hoursBetween(u.signedUpAt, u.gmailConnectedAt) ?? [])),
      firstSend: median(users.flatMap((u) => hoursBetween(u.signedUpAt, u.firstSentAt) ?? [])),
    },
    adoption: adoption(users),
  };
}

/** "45 min", "6 h", "3 days": how long a step takes, for people. */
export function formatHours(h: number | null): string {
  if (h === null) return "—";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${Math.round(h)} h`;
  return `${Math.round(h / 24)} days`;
}
