import Link from "next/link";
import { Switch } from "@/components/ui/Switch";
import { appRoutes } from "@/config/routes";
import { signatureCopy as copy } from "@/content/app/compose-options";

type Props = { text: string; include: boolean; onToggle: (on: boolean) => void };

const settingsLink = `${appRoutes.settings}#signature`;

/** Under the message: the signature that will be added, a switch to leave it off, and where to change it. */
export function SignatureBlock({ text, include, onToggle }: Props) {
  if (!text) {
    return (
      <p className="m-0 px-5 pb-3 text-[13px] text-muted sm:px-7">
        {copy.none}{" "}
        <Link href={settingsLink} className="font-semibold text-brand-ink">
          {copy.add}
        </Link>
      </p>
    );
  }
  return (
    <div className="mx-5 mb-3 rounded-2xl border border-line bg-paper px-4 py-3 sm:mx-7">
      <div className="flex items-center justify-between gap-3">
        <Switch on={include} onChange={onToggle} label={copy.include} />
        <Link href={settingsLink} className="text-[13px] font-semibold text-brand-ink">
          {copy.edit}
        </Link>
      </div>
      {include ? (
        <p className="mt-2 mb-0 text-[14px] leading-relaxed break-words whitespace-pre-line text-muted">
          {text}
        </p>
      ) : null}
    </div>
  );
}
