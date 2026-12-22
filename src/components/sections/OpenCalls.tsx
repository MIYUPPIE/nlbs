import { CalendarClock, GraduationCap } from "lucide-react";
import { event } from "@/data/event";
import { talentApplication as t } from "@/data/talent-application";
import { RegistrationDaysLeft } from "@/components/sections/RegistrationDaysLeft";
import { TalentCountdown } from "@/components/talent/TalentCountdown";
import { Container } from "@/components/ui/Container";
import { GoldButton } from "@/components/ui/GoldButton";
import { registrationClosure as c, registrationOpen, summitCta } from "@/lib/registration-window";
import { talentIntakeListed } from "@/lib/talent-form";
import { cn } from "@/lib/utils";

/**
 * What visitors can act on now, for inner pages: delegate registration (open
 * to the end of 10 March 2027) and the Talent Fund 2027 intake (1 to 31
 * January 2027) with its countdown. Each card drops out once its window has
 * closed at build time; with both closed nothing renders.
 * `talent={false}` leaves the talent card out on pages that already carry it.
 */
export function OpenCalls({ talent = true, className }: { talent?: boolean; className?: string }) {
  const showTalent = talent && talentIntakeListed;
  if (!registrationOpen && !showTalent) return null;
  const cta = summitCta();
  return (
    <section
      aria-label="Open now"
      data-testid="open-calls"
      className={cn("bg-ivory py-12 sm:py-16", className)}
    >
      <Container>
        <div className={cn("grid gap-4", registrationOpen && showTalent && "lg:grid-cols-2")}>
          {registrationOpen && (
            <div
              data-testid="open-calls-registration"
              className="flex flex-col justify-between gap-6 rounded-3xl bg-navy-950 p-7 text-white sm:p-9"
            >
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-gold uppercase">
                  <CalendarClock aria-hidden="true" className="size-4" />
                  Delegate registration is open
                </p>
                <p className="mt-4 font-display text-3xl">Secure your seat for {event.date.display}</p>
                <p className="mt-3 text-sm text-mist">
                  Open until{" "}
                  <time dateTime={c.lastDayIso} className="font-semibold text-white">
                    {c.lastDay}
                  </time>
                  , 11:59pm. <RegistrationDaysLeft className="font-semibold text-gold empty:hidden" />
                </p>
              </div>
              <GoldButton href={cta.href} className="self-start">
                {cta.label}
              </GoldButton>
            </div>
          )}
          {showTalent && (
            <div
              data-testid="open-calls-talent"
              className="flex flex-col justify-between gap-6 rounded-3xl border border-gold/40 bg-white p-7 sm:p-9"
            >
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-gold-ink uppercase">
                  <GraduationCap aria-hidden="true" className="size-4" />
                  Talent Fund 2027
                </p>
                <p className="mt-4 font-display text-3xl text-navy-950">{t.intake.title}</p>
                <TalentCountdown tone="light" className="mt-5" />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <GoldButton href={t.portal}>Talent Fund portal</GoldButton>
                <GoldButton href="/eligibility#talent-fund" variant="outline-dark" arrow={false}>
                  Who can apply
                </GoldButton>
              </div>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
