import { CircleCheck, CircleX, Mail, MessageCircle, Phone } from "lucide-react";
import { OpenCalls } from "@/components/sections/OpenCalls";
import { TalentCountdown } from "@/components/talent/TalentCountdown";
import {
  applicantNote,
  eligibilityContacts as c,
  eligibilityPage as p,
  pitchCriteria,
  talentCriteria,
} from "@/data/eligibility";
import { telLink, waLink } from "@/data/pitch-arena";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { GoldButton } from "@/components/ui/GoldButton";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FollowStrip } from "@/components/ui/SocialLinks";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Official eligibility criteria",
  description: `Who can apply to the NLBS 2027 Startup Pitch Arena and the Nigeria 2.0 Talent Fund 2027 cohort, what to submit, the dates and the fees. ${p.event}.`,
  path: "/eligibility",
});

function Yes({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-gold-ink" />
      <span>{children}</span>
    </li>
  );
}

function No({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-red-700" />
      <span>{children}</span>
    </li>
  );
}

function Timeline({ rows, label }: { rows: readonly { what: string; when: string }[]; label: string }) {
  return (
    <ol aria-label={label} className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white">
      {rows.map((r, i) => (
        <li key={r.what} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6">
          <span className="text-sm font-semibold text-navy-950 sm:w-56 sm:shrink-0">
            {i + 1}. {r.when}
          </span>
          <span className="text-sm text-ink">{r.what}</span>
        </li>
      ))}
    </ol>
  );
}

const h3 = "text-xs font-semibold tracking-[0.2em] text-gold-ink uppercase";

export default function EligibilityPage() {
  return (
    <>
      <PageHero eyebrow="NLBS 2027" title={p.title} lead={p.subtitle}>
        <p className="mt-4 max-w-2xl text-mist">Theme: {p.theme}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <GoldButton href="#pitch-arena" size="lg">
            Startup Pitch Arena
          </GoldButton>
          <GoldButton href="#talent-fund" variant="outline-light" size="lg">
            Nigeria 2.0 Talent Fund
          </GoldButton>
        </div>
      </PageHero>

      <Section tone="white" labelledBy="pitch-arena-title">
        <Container>
          <div id="pitch-arena" className="scroll-mt-28">
            <SectionHeading
              id="pitch-arena-title"
              eyebrow="1. Startup Pitch Arena"
              title={pitchCriteria.title}
              lead={pitchCriteria.forWhom}
            />
          </div>
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className={h3}>Who can apply</h3>
              <ul className="mt-4 space-y-3 text-ink" data-testid="pitch-who">
                {pitchCriteria.whoCanApply.map((x) => (
                  <Yes key={x}>{x}</Yes>
                ))}
              </ul>
              <h3 className={`${h3} mt-10`}>Not eligible</h3>
              <ul className="mt-4 space-y-3 text-ink" data-testid="pitch-not">
                {pitchCriteria.notEligible.map((x) => (
                  <No key={x}>{x}</No>
                ))}
              </ul>
            </div>
            <div>
              <h3 className={h3}>What to submit</h3>
              <ul className="mt-4 space-y-3 text-ink">
                {pitchCriteria.submit.map((x) => (
                  <Yes key={x}>{x}</Yes>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted">
                {pitchCriteria.closes} {pitchCriteria.finalists}
              </p>
              <h3 className={`${h3} mt-10`}>Timeline</h3>
              <Timeline rows={pitchCriteria.timeline} label="Pitch Arena timeline" />
              <h3 className={`${h3} mt-10`}>Fee</h3>
              <p className="mt-4 text-ink">{pitchCriteria.fee}</p>
              <p
                className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
                data-testid="fee-rule"
              >
                {pitchCriteria.feeRule}
              </p>
              <div className="mt-8">
                <GoldButton href="/startup-pitch#apply">Apply for the Pitch Arena</GoldButton>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="light" labelledBy="talent-fund-title">
        <Container>
          <div id="talent-fund" className="scroll-mt-28">
            <SectionHeading
              id="talent-fund-title"
              eyebrow="2. Nigeria 2.0 Talent Fund"
              title={talentCriteria.title}
              lead={talentCriteria.forWhom}
            />
          </div>
          <p className="mt-4 text-ink">
            {talentCriteria.movement} {talentCriteria.target}
          </p>
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className={h3}>Who can apply</h3>
              <ul className="mt-4 space-y-3 text-ink" data-testid="talent-who">
                {talentCriteria.whoCanApply.map((x) => (
                  <Yes key={x}>{x}</Yes>
                ))}
              </ul>
              <p className="mt-3 text-sm text-muted">{talentCriteria.nysc}</p>
              <h3 className={`${h3} mt-10`}>Priority areas</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {talentCriteria.priorityAreas.map((x) => (
                  <li
                    key={x}
                    className="rounded-full border border-line bg-white px-3 py-1.5 text-sm text-navy-950"
                  >
                    {x}
                  </li>
                ))}
              </ul>
              <h3 className={`${h3} mt-10`}>Not eligible</h3>
              <ul className="mt-4 space-y-3 text-ink" data-testid="talent-not">
                {talentCriteria.notEligible.map((x) => (
                  <No key={x}>{x}</No>
                ))}
              </ul>
            </div>
            <div>
              <h3 className={h3}>Application window</h3>
              <p className="mt-4 text-ink">{talentCriteria.window}</p>
              <TalentCountdown tone="light" className="mt-5" />
              <h3 className={`${h3} mt-10`}>Process</h3>
              <Timeline rows={talentCriteria.process} label="Talent Fund process" />
              <h3 className={`${h3} mt-10`}>Fee</h3>
              <p className="mt-4 text-ink">{talentCriteria.fee}</p>
              <div className="mt-8">
                <GoldButton href="/talentnigeria20">Go to the Talent Fund portal</GoldButton>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="white" labelledBy="note-title">
        <Container>
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="rounded-3xl border border-gold/50 bg-ivory p-8" data-testid="applicant-note">
              <h2 id="note-title" className="font-display text-3xl text-navy-950">
                Important note for applicants
              </h2>
              <p className="mt-4 text-ink">
                {applicantNote.pitch} {applicantNote.talent}
              </p>
              <p className="mt-3 font-semibold text-navy-950">{applicantNote.route}</p>
            </div>
            <div className="rounded-3xl border border-line p-8">
              <h2 className="font-display text-3xl text-navy-950">Enquiries</h2>
              <p className="mt-4 text-ink">
                {c.secretariat.name}, NLBS 2027 {c.secretariat.role}
              </p>
              <ul className="mt-4 space-y-3 text-sm">
                <li className="flex items-center gap-3">
                  <Phone aria-hidden="true" className="size-4 text-gold-ink" />
                  <a
                    href={telLink(c.secretariat.phone)}
                    className="font-semibold text-navy-700 underline underline-offset-2"
                  >
                    {c.secretariat.phone}
                  </a>
                </li>
                <li className="flex items-center gap-3">
                  <MessageCircle aria-hidden="true" className="size-4 text-gold-ink" />
                  <a
                    href={waLink(c.secretariat.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-navy-700 underline underline-offset-2"
                  >
                    {c.secretariat.whatsapp}
                  </a>
                  <span className="text-muted">({c.secretariat.whatsappNote})</span>
                </li>
                <li className="flex items-center gap-3">
                  <Mail aria-hidden="true" className="size-4 text-gold-ink" />
                  <a
                    href={`mailto:${c.email}`}
                    className="font-semibold text-navy-700 underline underline-offset-2"
                  >
                    {c.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </Container>
      </Section>

      <OpenCalls talent={false} />
      <FollowStrip />
    </>
  );
}
