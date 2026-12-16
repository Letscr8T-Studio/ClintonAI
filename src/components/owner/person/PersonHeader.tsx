import Link from "next/link";
import { isQuiet, stageOf, whereOf } from "@/lib/owner-stages";
import type { AppUser } from "@/types/owner-users";
import { EmailLink } from "../shared/PersonLink";

/** Who this is, how far they got and what they need next, with a way to email them. */
export function PersonHeader({ user, now }: { user: AppUser; now: number }) {
  const stage = stageOf(user);
  return (
    <header className="mb-6">
      <Link
        href="/owner/users"
        className="text-sm font-semibold text-brand no-underline hover:text-brand-deep"
      >
        <span aria-hidden="true">← </span>All users
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 font-display text-[28px] leading-tight font-bold tracking-tight sm:text-3xl">
            {user.name || user.email.split("@")[0]}
          </h1>
          <p className="m-0 mt-1 text-sm text-muted">{user.email}</p>
        </div>
        <EmailLink email={user.email} label="Email them" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-brand-tint px-3 py-1 font-semibold text-brand-ink">
          {stage.label}
        </span>
        <span className="text-muted">{stage.hint}</span>
        {isQuiet(user, now) ? (
          <span className="rounded-full bg-amber-bg px-3 py-1 font-semibold text-amber-ink">Gone quiet</span>
        ) : null}
        <span className="rounded-full border border-line-strong px-3 py-1 text-body">
          Uses: {whereOf(user)}
        </span>
      </div>
    </header>
  );
}
