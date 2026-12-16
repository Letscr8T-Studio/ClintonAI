import Link from "next/link";
import { cn } from "@/lib/cn";
import { STAGES, type StageKey } from "@/lib/owner-stages";
import { field } from "../styles";

type Props = { counts: Record<StageKey, number>; total: number; stage: StageKey | null; q: string };

const link = (stage: StageKey | null, q: string) => {
  const p = new URLSearchParams();
  if (stage) p.set("stage", stage);
  if (q) p.set("q", q);
  const s = p.toString();
  return s ? `/owner/users?${s}` : "/owner/users";
};

/** One button per stage, with how many people are in it, and a search by name or email. */
export function UsersFilters({ counts, total, stage, q }: Props) {
  const chip = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold whitespace-nowrap no-underline transition",
      active
        ? "border-brand bg-brand-tint text-brand-ink"
        : "border-line-strong bg-white text-body hover:bg-brand-wash",
    );
  return (
    <div className="mt-6 flex flex-col gap-3">
      <form action="/owner/users" method="get" role="search" className="flex gap-2">
        {stage ? <input type="hidden" name="stage" value={stage} /> : null}
        <label htmlFor="users-q" className="sr-only">
          Search by name or email
        </label>
        <input
          id="users-q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search by name or email"
          className={`${field} w-full max-w-sm py-2 text-sm`}
        />
        <button
          type="submit"
          className="rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-deep"
        >
          Search
        </button>
      </form>
      <nav aria-label="Filter by stage" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Link
          href={link(null, q)}
          aria-current={stage === null ? "true" : undefined}
          className={chip(stage === null)}
        >
          Everyone <span className="text-xs font-medium opacity-80">{total}</span>
        </Link>
        {STAGES.map((s) => (
          <Link
            key={s.key}
            href={link(s.key, q)}
            aria-current={stage === s.key ? "true" : undefined}
            title={s.hint}
            className={chip(stage === s.key)}
          >
            {s.label} <span className="text-xs font-medium opacity-80">{counts[s.key]}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
