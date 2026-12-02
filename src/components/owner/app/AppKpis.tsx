import type { AppOverview } from "@/lib/owner-app";
import { card } from "../styles";

function Kpi({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <div className={`${card} p-4 sm:p-5`}>
      <p className="m-0 text-xs font-medium text-muted">{label}</p>
      <p className="m-0 mt-1 font-display text-3xl font-bold tracking-tight tabular-nums">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      <p className="m-0 mt-2 text-xs text-subtle">{note}</p>
    </div>
  );
}

/** What people do with it: sending, Safe Send, and the mistakes Clinton AI catches. */
export function AppKpis({ o }: { o: AppOverview }) {
  return (
    <section aria-label="App numbers" className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Kpi
        label="Gmail connected"
        value={o.gmail.connected}
        note={`${o.gmail.share}% of people who signed up`}
      />
      <Kpi
        label="Emails sent"
        value={o.sending.total}
        note={`+${o.sending.week} this week · by ${o.sending.senders} ${o.sending.senders === 1 ? "person" : "people"}`}
      />
      <Kpi
        label="Safe Sends"
        value={o.safeSend.sent}
        note={`To ${o.safeSend.people} ${o.safeSend.people === 1 ? "person" : "people"} · ${o.safeSend.withdrawn} withdrawn`}
      />
      <Kpi
        label="Safe Send opened"
        value={`${o.safeSend.openRate}%`}
        note={`${o.safeSend.opened} of ${o.safeSend.people} people opened their link`}
      />
      <Kpi
        label="Mistakes flagged"
        value={o.checks.flagged}
        note={`${o.checks.fixRate}% fixed · in ${o.checks.flagging} of ${o.checks.run} checks`}
      />
      <Kpi
        label="Cancelled before sending"
        value={o.cancelled}
        note="Taken back from the Outbox during Smart Delay"
      />
    </section>
  );
}
