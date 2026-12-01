import { announcement } from "@/content/navigation";

/** The bar above the header. In its own labelled landmark, so all page content sits in one. */
export function Announcement() {
  return (
    <aside aria-label={announcement.label}>
      <a
        href={announcement.href}
        className="block bg-ink px-4 py-2.5 text-center text-[13px] text-on-brand no-underline hover:text-white"
      >
        {announcement.text} <span className="font-semibold text-white">{announcement.cta}</span>
      </a>
    </aside>
  );
}
