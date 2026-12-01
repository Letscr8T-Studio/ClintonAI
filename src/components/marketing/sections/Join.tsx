import { ButtonLink } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";
import { Section } from "@/components/ui/Section";
import { joinSection as j } from "@/content/join";
import { signUpHref } from "@/content/navigation";
import { StatusCards } from "../visuals/StatusCards";

/** The closing call to action: early access is open, so it goes straight to sign-in. */
export function Join() {
  return (
    <Section
      id={j.id}
      labelledBy={j.headingId}
      space="none"
      className="pt-[clamp(40px,6vw,72px)] pb-[clamp(64px,9vw,112px)]"
    >
      <div className="anim-panel grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))] items-center gap-[clamp(28px,4vw,56px)] rounded-[32px] border border-brand-mist bg-[linear-gradient(180deg,#EEF1FF_0%,#FFFFFF_100%)] px-[clamp(20px,5vw,64px)] py-[clamp(32px,6vw,72px)]">
        <div className="flex flex-col gap-4">
          <h2
            id={j.headingId}
            className="m-0 font-display text-[clamp(34px,4.6vw,56px)] leading-[1.05] font-bold tracking-[-0.04em]"
          >
            {j.titleStart} <span className="text-brand">{j.accent}</span> {j.titleEnd}
          </h2>
          <p className="m-0 text-[17px] leading-[1.6] text-muted">{j.body}</p>
          <div className="mt-2">
            <ButtonLink href={signUpHref} size="lg" className="px-[26px] shadow-cta">
              {j.cta} <ArrowRight />
            </ButtonLink>
          </div>
          <p className="m-0 max-w-[460px] text-[13px] leading-relaxed text-muted">{j.googleNote}</p>
        </div>
        <StatusCards />
      </div>
    </Section>
  );
}
