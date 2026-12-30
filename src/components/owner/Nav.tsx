"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icons = {
  overview: <path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" />,
  analytics: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.6.8 2.6 2.5 3 5.2" />
    </>
  ),
  feedback: <path d="M4 5h16v11H9l-5 4V5zM8 9h8M8 12h5" />,
  revenue: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="3" />
      <path d="M2.5 10h19M7 15h4" />
    </>
  ),
};

const items = [
  { href: "/owner/dashboard", label: "Overview", icon: icons.overview },
  { href: "/owner/analytics", label: "Analytics", icon: icons.analytics },
  { href: "/owner/users", label: "Users", icon: icons.users },
  { href: "/owner/revenue", label: "Revenue", icon: icons.revenue },
  { href: "/owner/feedback", label: "Feedback", icon: icons.feedback },
];

/** A person's own page counts as Users. */
const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function SideNav() {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="space-y-1">
      {items.map((it) => {
        const active = isActive(path, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              active ? "bg-brand-tint text-brand-deep" : "text-muted hover:bg-brand-wash hover:text-ink"
            }`}
          >
            <Icon>{it.icon}</Icon>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function TabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Dashboard"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {items.map((it) => {
        const active = isActive(path, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active ? "text-brand" : "text-muted"}`}
          >
            <Icon>{it.icon}</Icon>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
