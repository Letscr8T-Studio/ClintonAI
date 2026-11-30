"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { saveBrand } from "@/app/(app)/settings/actions";
import { brandCopy as copy } from "@/content/app/brand";
import { HEX_COLOR, isReadableAccent } from "@/lib/brand";
import type { PageBrand } from "@/types/brand";
import { BrandColorField } from "./BrandColorField";
import { BrandLogoField } from "./BrandLogoField";
import { BrandPreview } from "./BrandPreview";
import { SaveStatus, type SaveState } from "./SaveStatus";

type Fields = { name: string; tagline: string; website: string; color: string };
type Props = { initial: PageBrand | null; senderName: string; senderEmail: string };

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

/** How the Safe Send page looks: logo, name, tagline, website, colour, with a live preview. */
export function BrandSetting({ initial, senderName, senderEmail }: Props) {
  const start: Fields = {
    name: initial?.name ?? "",
    tagline: initial?.tagline ?? "",
    website: initial?.website ?? "",
    color: initial?.color ?? "",
  };
  const [saved, setSaved] = useState(start);
  const [fields, setFields] = useState(start);
  const [logoUrl, setLogoUrl] = useState(initial?.logoUrl ?? null);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const [pending, startTransition] = useTransition();
  const set = (key: keyof Fields) => (value: string) => setFields((f) => ({ ...f, [key]: value }));

  const color = fields.color.toUpperCase();
  const previewColor = HEX_COLOR.test(color) && isReadableAccent(color) ? color : null;
  const preview: PageBrand = {
    name: fields.name.trim() || null,
    tagline: fields.tagline.trim() || null,
    website: fields.website.trim() ? `https://${fields.website.trim().replace(/^https?:\/\//i, "")}` : null,
    color: previewColor,
    logoUrl,
  };
  const unchanged = JSON.stringify(fields) === JSON.stringify(saved);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setStatus({ kind: "saving" });
    startTransition(async () => {
      const result = await saveBrand(fields);
      if (!result.ok) return setStatus({ kind: "error", text: result.error });
      setSaved(fields);
      setStatus({ kind: "saved", text: copy.saved });
    });
  };

  return (
    <div className="grid gap-6 rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={submit} className="flex min-w-0 flex-col gap-5">
        <BrandLogoField url={logoUrl} onChange={setLogoUrl} />
        <TextField field="name" value={fields.name} onChange={set("name")} max={60} />
        <TextField field="tagline" value={fields.tagline} onChange={set("tagline")} max={120} />
        <TextField field="website" value={fields.website} onChange={set("website")} max={200} />
        <BrandColorField value={fields.color} onChange={set("color")} />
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
      <BrandPreview brand={preview} senderName={senderName} senderEmail={senderEmail} />
    </div>
  );
}
