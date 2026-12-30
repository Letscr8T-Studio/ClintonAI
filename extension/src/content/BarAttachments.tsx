import { useRef } from "react";
import { PaperclipIcon } from "@/components/ui/app-icons";
import { Close } from "@/components/ui/icons";
import { attachCopy as copy } from "@/content/app/compose-options";
import { extensionSendCopy } from "@/content/extension-send";
import { formatBytes } from "@/lib/files";
import type { BarAttachment } from "./useBarAttachments";

type Props = {
  items: BarAttachment[];
  notice: string | null;
  onAdd: (files: File[]) => void;
  onRemove: (key: string) => void;
};

const status = (file: BarAttachment) =>
  file.status === "uploading"
    ? copy.uploading
    : file.status === "failed"
      ? copy.failed
      : formatBytes(file.size);

/**
 * Clinton AI's own Attach, in the send section. Files picked here go with the email when Clinton
 * AI sends it, Safe Send included. Gmail's paperclip files can't (they stay on Google's servers).
 */
export function BarAttachments({ items, notice, onAdd, onRemove }: Props) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-[13px] font-semibold text-ink hover:bg-paper"
      >
        <PaperclipIcon size={15} />
        {extensionSendCopy.attach}
      </button>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        aria-label={copy.label}
        onChange={(e) => {
          onAdd(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      {items.length ? (
        <ul aria-label={copy.listLabel} className="m-0 flex list-none flex-col gap-1.5 p-0">
          {items.map((file) => (
            <li
              key={file.key}
              className={`flex items-center gap-2 rounded-lg border py-1 pr-1 pl-2.5 text-xs ${
                file.status === "failed" ? "border-danger bg-danger-bg" : "border-line bg-paper"
              }`}
            >
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{file.name}</span>
              <span className="shrink-0 text-muted" aria-live="polite">
                {status(file)}
              </span>
              <button
                type="button"
                onClick={() => onRemove(file.key)}
                aria-label={copy.remove(file.name)}
                className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-line hover:text-ink"
              >
                <Close size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {notice ? (
        <p role="alert" className="m-0 text-xs font-medium text-danger-ink">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
