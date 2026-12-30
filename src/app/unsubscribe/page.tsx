import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { unsubscribeCopy as copy } from "@/content/app/lifecycle-emails";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

type Props = { searchParams: Promise<{ u?: string; t?: string; done?: string; invalid?: string }> };

/**
 * Where the footer link of a welcome or tip email lands. A button, not the link itself, does the
 * unsubscribing: mail scanners that open links can't unsubscribe anyone by accident.
 */
export default async function UnsubscribePage({ searchParams }: Props) {
  const { u, t, done, invalid } = await searchParams;
  const action = u && t ? `/api/unsubscribe?${new URLSearchParams({ u, t, page: "1" })}` : null;
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-5 py-12">
      <Logo href="/" />
      <h1 className="m-0 font-display text-3xl font-bold tracking-tight">{copy.title}</h1>
      {done ? (
        <p role="status" className="m-0 text-body">
          {copy.done}
        </p>
      ) : invalid || !action ? (
        <p className="m-0 text-body">{copy.invalid}</p>
      ) : (
        <form action={action} method="post" className="flex flex-col items-start gap-4">
          <p className="m-0 text-body">{copy.body}</p>
          <Button type="submit">{copy.button}</Button>
        </form>
      )}
      <Link href="/" className="text-sm font-semibold text-brand">
        {copy.home}
      </Link>
    </main>
  );
}
