import Link from "next/link";

type Props = { id: string; email: string; name: string | null; compact?: boolean };

/** A person's name and email, linking to their page in the console. */
export function PersonLink({ id, email, name, compact = false }: Props) {
  return (
    <Link href={`/owner/users/${id}`} className="group block min-w-0 no-underline">
      <span className="block truncate font-semibold text-ink group-hover:text-brand">
        {name || email.split("@")[0]}
      </span>
      {compact ? null : <span className="block truncate text-xs text-muted">{email}</span>}
    </Link>
  );
}

/** Opens the founder's mail app with this person as the recipient. */
export function EmailLink({ email, label = "Email" }: { email: string; label?: string }) {
  return (
    <a
      href={`mailto:${email}`}
      className="shrink-0 rounded-lg border border-line-strong px-2.5 py-1 text-xs font-semibold text-body no-underline hover:border-brand-mist hover:bg-brand-wash"
    >
      {label}
      <span className="sr-only"> {email}</span>
    </a>
  );
}
