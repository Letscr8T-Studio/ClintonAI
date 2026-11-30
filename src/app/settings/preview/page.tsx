import type { Metadata } from "next";
import Link from "next/link";
import { RecipientView } from "@/components/safe-send/RecipientView";
import { appRoutes } from "@/config/routes";
import { brandPreviewSample as sample } from "@/content/app/brand";
import { listAccounts } from "@/server/accounts/repository";
import { requireProfile } from "@/server/auth/user";
import { getBrand } from "@/server/brand/repository";

// The signed-in user's Safe Send page exactly as recipients see it, with their saved brand and a
// sample message. Outside the (app) layout on purpose: the page brings its own landmarks.
export const metadata: Metadata = { title: "Private page preview", robots: { index: false } };

const HOUR = 60 * 60 * 1000;

export default async function PrivatePagePreview() {
  const [{ user, profile }, accounts] = await Promise.all([requireProfile(), listAccounts()]);
  const brand = await getBrand(user.id);
  const email = accounts.find((a) => a.status === "active")?.email ?? user.email ?? "";
  const name = profile.display_name || email;
  // Rendered per request, so "now" is the visitor's view time.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <RecipientView
      view={{
        kind: "readable",
        senderName: name,
        senderEmail: email,
        brand,
        recipientEmail: sample.recipientEmail,
        subject: sample.subject,
        sentAt: new Date(now - HOUR).toISOString(),
        expiresAt: new Date(now + 23 * HOUR).toISOString(),
        body: `${sample.body}${name.split(" ")[0]}`,
        signature: profile.signature,
      }}
      banner={
        <p className="m-0 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl bg-night px-4 py-3 text-center text-[13px] text-white">
          {sample.banner}
          <Link href={`${appRoutes.settings}#private-page`} className="font-semibold text-white underline">
            {sample.back}
          </Link>
        </p>
      }
    />
  );
}
