import { CircleCheck } from "lucide-react";
import { talentApplication as t } from "@/data/talent-application";
import { TalentCountdown } from "@/components/talent/TalentCountdown";
import { Container } from "@/components/ui/Container";
import { GoldButton } from "@/components/ui/GoldButton";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { talentIntakeListed } from "@/lib/talent-form";

/**
 * Homepage: the Talent Fund 2027 intake (1 to 31 January 2027, no extension)
 * with a live countdown, straight after delegate registration. Gone from
 * builds made after the window closes.
 */
export function TalentIntakeSection() {
  if (!talentIntakeListed) return null;
  const i = t.intake;
  return (
    <Section tone="light" id="talent-2027" labelledBy="talent-2027-title" className="scroll-mt-20">
      <Container size="wide">
        <div
          data-testid="home-talent-intake"
          className="grid gap-10 rounded-[2rem] border border-gold/40 bg-white p-7 sm:p-10 lg:grid-cols-12 lg:gap-14 lg:p-14"
        >
          <div className="min-w-0 lg:col-span-7">
            <SectionHeading id="talent-2027-title" eyebrow="Talent Fund 2027" title={i.title} lead={i.body} />
            <ul className="mt-6 space-y-3">
              {[i.who, i.carriedForward].map((line) => (
                <li key={line} className="flex gap-3 text-sm text-muted">
                  <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold-ink" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-6 lg:col-span-5">
            <TalentCountdown tone="light" />
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <GoldButton href={t.portal}>Talent Fund portal</GoldButton>
              <GoldButton href="/eligibility#talent-fund" variant="outline-dark" arrow={false}>
                Who can apply
              </GoldButton>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
