import type { Metadata } from "next";
import { GmailCard } from "@/components/app/gmail/GmailCard";
import { AppearanceSetting } from "@/components/app/settings/AppearanceSetting";
import { ExtensionCard } from "@/components/app/ExtensionCard";
import { BrandSetting } from "@/components/app/settings/BrandSetting";
import { DelaySetting } from "@/components/app/settings/DelaySetting";
import { NameSetting } from "@/components/app/settings/NameSetting";
import { OpenTrackingSetting } from "@/components/app/settings/OpenTrackingSetting";
import { PlanUsage, type Returned } from "@/components/app/settings/PlanUsage";
import { PrivacySummary } from "@/components/app/settings/PrivacySummary";
import { SettingsSection } from "@/components/app/settings/SettingsSection";
import { SignatureSetting } from "@/components/app/settings/SignatureSetting";
import { brandCopy } from "@/content/app/brand";
import { extensionCopy } from "@/content/app/extension";
import { settingsCopy as copy } from "@/content/app/settings";
import { planCopy } from "@/content/app/usage";
import { listAccounts } from "@/server/accounts/repository";
import { requireProfile } from "@/server/auth/user";
import { billingEnabled, loadPlanStatus } from "@/server/billing/service";
import { getBrand } from "@/server/brand/repository";
import { getTheme } from "@/server/theme";
import { getUsageReport } from "@/server/usage/service";

export const metadata: Metadata = { title: "Settings" };

type Props = { searchParams: Promise<{ billing?: string | string[] }> };

export default async function SettingsPage({ searchParams }: Props) {
  const [{ user, profile }, accounts, theme, { billing }] = await Promise.all([
    requireProfile(),
    listAccounts(),
    getTheme(),
    searchParams,
  ]);
  const back = billing === "success" || billing === "cancelled" ? billing : null;
  // Sync before reading usage, so a fresh Pro shows with Pro's limits.
  const status = await loadPlanStatus(user, back === "success");
  const [brand, usage] = await Promise.all([getBrand(user.id), getUsageReport(user)]);
  const returned: Returned | null =
    back === "success" ? (status?.source === "paid" ? "success" : "pending") : back;
  const sender = accounts.find((a) => a.status === "active")?.email ?? user.email;

  return (
    <div className="flex flex-col gap-10">
      <header className="cl-rise">
        <h1 className="m-0 font-display text-[clamp(32px,4vw,44px)] font-bold tracking-[-0.04em]">
          {copy.title}
        </h1>
        <p className="mt-2 mb-0 max-w-[560px] text-muted">{copy.body}</p>
      </header>

      <SettingsSection id={planCopy.id} title={planCopy.title} body={planCopy.body} delay={40}>
        <PlanUsage
          plan={usage.plan}
          items={usage.items}
          status={status}
          billing={billingEnabled()}
          returned={returned}
        />
      </SettingsSection>

      <SettingsSection id={copy.delay.id} title={copy.delay.title} body={copy.delay.body} delay={60}>
        <DelaySetting initialSeconds={profile.default_delay_seconds} />
      </SettingsSection>

      <SettingsSection id={copy.name.id} title={copy.name.title} body={copy.name.body} delay={120}>
        <NameSetting initialName={profile.display_name ?? ""} email={sender} />
      </SettingsSection>

      <SettingsSection
        id={copy.signature.id}
        title={copy.signature.title}
        body={copy.signature.body}
        delay={125}
      >
        <SignatureSetting initial={profile.signature ?? ""} />
      </SettingsSection>

      <SettingsSection id={brandCopy.id} title={brandCopy.title} body={brandCopy.body} delay={130}>
        <BrandSetting
          initial={brand}
          senderName={profile.display_name || sender || ""}
          senderEmail={sender ?? ""}
          signature={profile.signature}
        />
      </SettingsSection>

      <SettingsSection
        id={copy.tracking.id}
        title={copy.tracking.title}
        body={copy.tracking.body}
        delay={140}
      >
        <OpenTrackingSetting initialOn={profile.open_tracking} />
      </SettingsSection>

      <SettingsSection
        id={copy.appearance.id}
        title={copy.appearance.title}
        body={copy.appearance.body}
        delay={150}
      >
        <AppearanceSetting initialTheme={theme} />
      </SettingsSection>

      <SettingsSection id={copy.gmail.id} title={copy.gmail.title} delay={180}>
        <GmailCard accounts={accounts} outcome={null} />
      </SettingsSection>

      <SettingsSection
        id={extensionCopy.id}
        title={extensionCopy.title}
        body={extensionCopy.settingsBody}
        delay={200}
      >
        <ExtensionCard />
      </SettingsSection>

      <SettingsSection id={copy.privacy.id} title={copy.privacy.title} delay={240}>
        <PrivacySummary />
      </SettingsSection>
    </div>
  );
}
