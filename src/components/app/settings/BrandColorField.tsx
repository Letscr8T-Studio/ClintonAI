"use client";

import { useId } from "react";
import { brandCopy } from "@/content/app/brand";
import { HEX_COLOR, isReadableAccent } from "@/lib/brand";
import { cn } from "@/lib/cn";

const copy = brandCopy.color;

type Props = { value: string; onChange: (hex: string) => void };

/**
 * The page's accent: a few readable presets, any custom colour, or our default (empty). Colours
 * too light to read on white are flagged here and refused on save.
 */
export function BrandColorField({ value, onChange }: Props) {
  const hintId = useId();
  const hexId = useId();
  const pickerId = useId();
  const hex = value.toUpperCase();
  const complete = HEX_COLOR.test(hex);
  const tooLight = complete && !isReadableAccent(hex);

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" aria-describedby={hintId}>
      <legend className="mb-1 block p-0 text-sm font-medium text-body">{copy.legend}</legend>
      <p id={hintId} className="mt-0 mb-3 text-[13px] text-muted">
        {copy.hint}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {copy.presets.map((preset) => (
          <button
            key={preset.value}
            type="button"
            aria-pressed={hex === preset.value}
            aria-label={preset.name}
            title={preset.name}
            onClick={() => onChange(preset.value)}
            className={cn(
              "size-9 cursor-pointer rounded-full border-2 border-surface ring-2 ring-transparent",
              hex === preset.value && "ring-ink",
            )}
            style={{ background: preset.value }}
          />
        ))}
        <button
          type="button"
          onClick={() => onChange("")}
          aria-pressed={hex === ""}
          className={cn(
            "min-h-9 cursor-pointer rounded-full border border-line-strong px-3 text-[13px] font-medium text-body hover:bg-paper",
            hex === "" && "border-ink text-ink",
          )}
        >
          {copy.reset}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label htmlFor={pickerId} className="sr-only">
          {copy.custom}
        </label>
        <input
          id={pickerId}
          type="color"
          value={complete ? hex.toLowerCase() : "#2e4cf6"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-10 w-12 cursor-pointer rounded-xl border border-line-strong bg-surface p-1"
        />
        <label htmlFor={hexId} className="text-[13px] text-muted">
          {copy.hex}
        </label>
        <input
          id={hexId}
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
          maxLength={7}
          placeholder="#2E4CF6"
          spellCheck={false}
          aria-invalid={tooLight || undefined}
          className="min-h-10 w-28 rounded-xl border border-line-strong bg-surface px-3 font-mono text-[14px] text-ink uppercase outline-none focus:border-brand"
        />
      </div>
      {tooLight ? (
        <p role="alert" className="mt-2 mb-0 text-[13px] font-medium text-danger-ink">
          {copy.tooLight}
        </p>
      ) : null}
    </fieldset>
  );
}
