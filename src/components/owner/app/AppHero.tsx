import type { AppOverview } from "@/lib/owner-app";
import { Sparkline } from "../Sparks";

/** The first thing on the Overview: how many people use Clinton AI, and how many are new. */
export function AppHero({ o }: { o: AppOverview }) {
  return (
    <section
      aria-label="App users"
      className="relative overflow-hidden rounded-3xl bg-night p-6 text-white sm:p-8"
    >
      <div className="relative z-10 max-w-md">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-amber" /> App
        </p>
        <p className="mt-4 font-display text-6xl leading-none font-extrabold tracking-tight tabular-nums sm:text-7xl">
          {o.users.total.toLocaleString()}
        </p>
        <p className="mt-2 text-white/80">people have signed up to the app</p>
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
          <span>+{o.users.today} today</span>
          <span>+{o.users.week} this week</span>
          <span>{o.users.active} active this week</span>
        </p>
      </div>
      <Sparkline
        values={o.users.cumulative}
        className="absolute inset-x-0 bottom-0 h-24 w-full text-brand-light sm:right-0 sm:left-auto sm:h-32 sm:w-3/5"
      />
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-16 size-72 rounded-full bg-brand/30 blur-3xl"
      />
    </section>
  );
}
