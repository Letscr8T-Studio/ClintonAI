"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { saveBrand } from "@/app/(app)/settings/actions";
import { appRoutes } from "@/config/routes";
import { brandCopy as copy } from "@/content/app/brand";
import { HEX_COLOR, isReadableAccent } from "@/lib/brand";
import type { PageBrand } from "@/types/brand";
import { BrandColorField } from "./BrandColorField";
import { BrandLogoField } from "./BrandLogoField";
import { BrandPreview } from "./BrandPreview";
import { SaveStatus, type SaveState } from "./SaveStatus";

type Fields = {
  name: string;
  tagline: string;
  website: string;
  primaryColor: string;
  secondaryColor: string;
};
type Props = {
  initial: PageBrand | null;
  senderName: string;
  senderEmail: string;
  /** Their saved signature, for the preview's sign-off. */
  signature?: string | null;
};

const input =
  "min-h-12 w-full min-w-0 rounded-2xl border border-line-strong bg-surface px-4 text-[15px] text-ink outline-none focus:border-brand";

function TextField({
  field,
  value,
  onChange,
  max,
}: {
  field: keyof typeof copy.fields;
  value: string;
  onChange: (v: string) => void;
  max: number;
}) {
  const id = useId();
  const { label, hint, placeholder } = copy.fields[field];
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-body">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={max}
        placeholder={placeholder}
        aria-describedby={`${id}-hint`}
        className={input}
      />
      <p id={`${id}-hint`} className="mt-1 mb-0 text-[13px] text-muted">
        {hint}
      </p>
    </div>
  );
}

/** How the Safe Send page looks: logo, name, tagline, website, two colours, with a live preview. */
export function BrandSetting({ initial, senderName, senderEmail, signature = null }: Props) {
  const start: Fields = {
    name: initial?.name ?? "",
    tagline: initial?.tagline ?? "",
    website: initial?.website ?? "",
    primaryColor: initial?.primaryColor ?? "",
    secondaryColor: initial?.secondaryColor ?? "",
  };
  const [saved, setSaved] = useState(start);
  const [fields, setFields] = useState(start);
  const [logoUrl, setLogoUrl] = useState(initial?.logoUrl ?? null);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const [pending, startTransition] = useTransition();
  const [opening, setOpening] = useState(false);
  const router = useRouter();
  const set = (key: keyof Fields) => (value: string) => setFields((f) => ({ ...f, [key]: value }));

  const primary = fields.primaryColor.toUpperCase();
  const secondary = fields.secondaryColor.toUpperCase();
  const preview: PageBrand = {
    name: fields.name.trim() || null,
    tagline: fields.tagline.trim() || null,
    website: fields.website.trim() ? `https://${fields.website.trim().replace(/^https?:\/\//i, "")}` : null,
    primaryColor: isReadableAccent(primary) ? primary : null,
    secondaryColor: HEX_COLOR.test(secondary) ? secondary : null,
    logoUrl,
  };
  const unchanged = JSON.stringify(fields) === JSON.stringify(saved);

  /** Saves the form; true when it's saved (or nothing changed). */
  const save = async (): Promise<boolean> => {
    if (unchanged) return true;
    setStatus({ kind: "saving" });
    const result = await saveBrand(fields);
    if (!result.ok) {
      setStatus({ kind: "error", text: result.error });
      return false;
    }
    setSaved(fields);
    setStatus({ kind: "saved", text: copy.saved });
    return true;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => void (await save()));
  };

  // The full preview shows the saved brand, so save what's on screen first.
  const openFull = async () => {
    setOpening(true);
    if (await save()) router.push(appRoutes.settingsPreview);
    else setOpening(false);
  };

  return (
    <div className="grid gap-6 rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={submit} className="flex min-w-0 flex-col gap-5">
        <BrandLogoField url={logoUrl} onChange={setLogoUrl} />
        <TextField field="name" value={fields.name} onChange={set("name")} max={60} />
        <TextField field="tagline" value={fields.tagline} onChange={set("tagline")} max={120} />
        <TextField field="website" value={fields.website} onChange={set("website")} max={200} />
        <BrandColorField kind="primary" value={fields.primaryColor} onChange={set("primaryColor")} />
        <BrandColorField kind="secondary" value={fields.secondaryColor} onChange={set("secondaryColor")} />
        <div className="flex flex-col gap-2">
          <button
            type="submit"
            disabled={pending || unchanged}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center self-start rounded-2xl bg-night px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending ? copy.saving : copy.save}
          </button>
          <SaveStatus state={status} savingText={copy.saving} />
        </div>
      </form>
      <BrandPreview
        brand={preview}
        senderName={senderName}
        senderEmail={senderEmail}
        signature={signature}
        onOpenFull={() => void openFull()}
        opening={opening}
      />
    </div>
  );
}
