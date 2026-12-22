import Link from "next/link";
import { OpenCalls } from "@/components/sections/OpenCalls";
import { CircleCheck, CircleX, Mail, MessageCircle, Phone } from "lucide-react";
import { event } from "@/data/event";
import {
  applicationAsks,
  applySteps,
  benefitsTop10,
  benefitsTop50,
  cannotApply,
  eligibility,
  expectations,
  focusSectors,
  judgingCriteria,
  judgingRules,
  keyDates,
  noPrizes,
  pitchArenaBrief as brief,
  pitchContacts as pc,
  pitchDates,
  pitchFees,
  talentFundFirst,
  telLink,
  waLink,
} from "@/data/pitch-arena";
import { PageHero } from "@/components/layout/PageHero";
import { PitchApplicationForm } from "@/components/forms/PitchApplicationForm";
import { CTASection } from "@/components/sections/CTASection";
import { Container } from "@/components/ui/Container";
import { GoldButton } from "@/components/ui/GoldButton";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { pageMetadata } from "@/lib/metadata";
import { FollowStrip } from "@/components/ui/SocialLinks";

export const metadata = pageMetadata({
  title: "Startup Pitch Arena",
  description: `Apply to the NLBS 2027 Startup Pitch Arena: the Top 50 startups exhibit and the Top 10 pitch live to investors on ${event.date.display}, ${event.venue.display}. Free to apply until ${pitchDates.deadline}.`,
  path: "/startup-pitch",
});

function Check({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-gold-ink" />
      <span>{children}</span>
    </li>
  );
}

export default function StartupPitchPage() {
  return (
    <>
      <PageHero
        eyebrow="NLBS 2027 · Startup Pitch Arena"
        title="Your prize is the investor in the room"
        lead={brief.intro}
      >
        <p className="mt-4 max-w-2xl text-mist">{brief.promise}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <GoldButton href="#apply" size="lg">
            Apply for the Pitch Arena
          </GoldButton>
          <GoldButton href="#dates" variant="outline-light" size="lg" arrow={false}>
            Deadline {pitchDates.deadline}
          </GoldButton>
        </div>
      </PageHero>

      <Section tone="white" labelledBy="what-title">
        <Container>
          <SectionHeading
            id="what-title"
            eyebrow="What is the Pitch Arena?"
            title="A marketplace for investment"
            lead={brief.sayItAsItIs}
          />
          <ul role="list" className="mt-12 grid gap-4 sm:grid-cols-3">
            {brief.highlights.map((h) => (
              <li key={h.label} className="rounded-3xl border border-line bg-ivory p-8">
                <p className="font-display text-6xl text-navy-950">{h.value}</p>
                <p className="mt-3 text-muted">{h.label}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-muted">{brief.top10Recognition}</p>
          <p className="mt-2 text-sm text-muted">
            {event.date.display} · {event.date.hoursDisplay} · {event.date.doorsDisplay} · {event.venue.name},{" "}
            {event.venue.address}
          </p>
        </Container>
      </Section>

      <Section tone="light" labelledBy="who-title">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionHeading
                id="who-title"
                eyebrow="Who can apply?"
                title="You can apply if all six are true"
              />
              <ol className="mt-8 space-y-4 text-ink">
                {eligibility.map((rule, i) => (
                  <li key={rule} className="flex gap-4">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-950 text-sm font-semibold text-gold">
                      {i + 1}
                    </span>
                    <span className="pt-1">{rule}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-3xl border border-line bg-white p-8">
                <h3 className="text-xs font-semibold tracking-[0.2em] text-gold-ink uppercase">
                  Focus sectors
                </h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {focusSectors.map((s) => (
                    <li key={s} className="rounded-full border border-line px-3 py-1.5 text-sm text-navy-950">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-3xl border border-line bg-white p-8">
                <h3 className="text-xs font-semibold tracking-[0.2em] text-gold-ink uppercase">
                  Who cannot apply
                </h3>
                <ul className="mt-4 space-y-3 text-sm text-muted">
                  {cannotApply.map((c) => (
                    <li key={c} className="flex items-start gap-3">
                      <CircleX aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-700" />
                      {c}
                    </li>
                  ))}
                </ul>
                <p className="mt-5 text-sm text-ink">
                  {talentFundFirst}{" "}
                  <Link
                    href="/talentnigeria20"
                    className="font-semibold text-navy-700 underline underline-offset-2"
                  >
                    Talent Fund portal
                  </Link>
                </p>
                <p className="mt-3 text-sm">
                  <Link
                    href="/eligibility"
                    className="font-semibold text-navy-700 underline underline-offset-2"
                  >
                    Read the official eligibility criteria
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="white" labelledBy="how-title">
        <Container>
          <SectionHeading
            id="how-title"
            eyebrow="How to apply"
            title="Five steps from application to the main stage"
          />
          <ol className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-5">
            {applySteps.map((s, i) => (
              <li key={s.title} className="bg-white p-6">
                <span className="font-display text-3xl text-gold-ink">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-semibold text-navy-950">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.detail}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 rounded-3xl bg-ivory p-8">
            <h3 className="font-semibold text-navy-950">The form asks for</h3>
            <ul className="mt-4 grid gap-3 text-sm text-ink sm:grid-cols-2">
              {applicationAsks.map((a) => (
                <Check key={a}>{a}</Check>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      <Section tone="deep" labelledBy="judging-title">
        <Container>
          <SectionHeading
            id="judging-title"
            tone="dark"
            eyebrow="Judging criteria"
            title="How you will be scored, out of 100"
          />
          <div
            className="mt-12 overflow-x-auto rounded-3xl border border-white/10"
            role="region"
            aria-label="Judging criteria"
            tabIndex={0}
          >
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="bg-white/[0.04] text-xs tracking-[0.16em] text-gold uppercase">
                <tr>
                  <th scope="col" className="p-5">
                    Criteria
                  </th>
                  <th scope="col" className="p-5">
                    Weight
                  </th>
                  <th scope="col" className="p-5">
                    What judges are looking for
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {judgingCriteria.map((c, i) => (
                  <tr key={c.title}>
                    <th scope="row" className="p-5 font-semibold text-white">
                      {i + 1}. {c.title}
                    </th>
                    <td className="p-5 font-display text-2xl text-gold">{c.weight}%</td>
                    <td className="p-5 text-mist">{c.lookingFor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-10 text-sm font-semibold text-white">Judging rules</h3>
          <ul className="mt-4 space-y-2 text-sm text-mist">
            {judgingRules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="white" labelledBy="fees-title">
        <Container>
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <SectionHeading id="fees-title" eyebrow="Fees" title="Applying is free" />
              <div className="mt-8 rounded-3xl border border-gold/50 bg-ivory p-8">
                <p className="text-xs font-semibold tracking-[0.2em] text-gold-ink uppercase">
                  Exhibition Fee · {pitchFees.exhibitionWho}
                </p>
                <p className="mt-3 font-display text-5xl text-navy-950">{pitchFees.exhibitionDisplay}</p>
                <h3 className="mt-6 text-sm font-semibold text-navy-950">It covers</h3>
                <ul className="mt-3 space-y-3 text-sm text-ink">
                  {pitchFees.covers.map((c) => (
                    <Check key={c}>{c}</Check>
                  ))}
                </ul>
              </div>
              <p className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm leading-relaxed text-red-900">
                <strong className="font-semibold">Say it as it is: </strong>
                {pitchFees.warning}
              </p>
              <p
                data-testid="fee-deadline"
                className="mt-4 rounded-2xl border border-line bg-ivory p-5 text-sm leading-relaxed font-semibold text-navy-950"
              >
                {pitchFees.deadlineRule}
              </p>
            </div>
            <div>
              <SectionHeading
                id="benefits-title"
                eyebrow="What you get"
                title="This Arena is about investors, not prizes"
              />
              <h3 className="mt-8 text-sm font-semibold text-navy-950">For all Top 50 startups</h3>
              <ul className="mt-3 space-y-3 text-sm text-ink">
                {benefitsTop50.map((b) => (
                  <Check key={b}>{b}</Check>
                ))}
              </ul>
              <h3 className="mt-8 text-sm font-semibold text-navy-950">
                For the Top 10 finalists, in addition
              </h3>
              <ul className="mt-3 space-y-3 text-sm text-ink">
                {benefitsTop10.map((b) => (
                  <Check key={b.title}>
                    <strong className="font-semibold text-navy-950">{b.title}:</strong> {b.detail}
                  </Check>
                ))}
              </ul>
              <div className="mt-8 rounded-2xl bg-navy-950 p-6 text-white">
                <p className="font-semibold">{noPrizes.title}</p>
                <p className="mt-1 text-sm text-mist">{noPrizes.line}</p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="light" labelledBy="expect-title">
        <Container>
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <SectionHeading
                id="expect-title"
                eyebrow="What we expect from you"
                title="Come ready to raise"
              />
              <ul className="mt-8 space-y-3 text-ink">
                {expectations.map((x) => (
                  <Check key={x}>{x}</Check>
                ))}
              </ul>
            </div>
            <div id="dates" className="scroll-mt-28">
              <SectionHeading id="dates-title" eyebrow="Key dates" title="Mark your calendar" />
              <dl className="mt-8 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white">
                {keyDates.map((d) => (
                  <div
                    key={d.milestone}
                    className={
                      d.highlight
                        ? "flex justify-between gap-4 bg-navy-950 p-5 text-white"
                        : "flex justify-between gap-4 p-5"
                    }
                  >
                    <dt className={d.highlight ? "font-semibold" : "text-muted"}>{d.milestone}</dt>
                    <dd
                      className={
                        d.highlight
                          ? "text-right font-semibold text-gold"
                          : "text-right font-semibold text-navy-950"
                      }
                    >
                      {d.iso ? <time dateTime={d.iso}>{d.date}</time> : d.date}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-sm font-semibold text-navy-950">{pitchDates.noLate}</p>
            </div>
          </div>
        </Container>
      </Section>

      <section
        id="apply"
        aria-label="Apply for the Pitch Arena"
        className="surface-light scroll-mt-20 bg-ivory py-16 sm:py-20 lg:py-24"
      >
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-8">
              <PitchApplicationForm />
            </div>
            <aside className="lg:col-span-4" aria-labelledby="pitch-contact-title">
              <div className="rounded-3xl bg-navy-950 p-8 text-white lg:sticky lg:top-28">
                <h2
                  id="pitch-contact-title"
                  className="text-xs font-semibold tracking-[0.22em] text-gold uppercase"
                >
                  Questions? Contact the Secretariat
                </h2>
                <ul className="mt-6 space-y-5 text-sm">
                  <li>
                    <p className="font-semibold">
                      {pc.secretariat.name}{" "}
                      <span className="font-normal text-mist">· {pc.secretariat.role}</span>
                    </p>
                    <a
                      href={telLink(pc.secretariat.phone)}
                      className="mt-1 flex items-center gap-2 text-mist hover:text-gold"
                    >
                      <Phone aria-hidden="true" className="size-4 text-gold" />
                      {pc.secretariat.phone}
                    </a>
                    <a
                      href={waLink(pc.secretariat.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 flex items-center gap-2 text-mist hover:text-gold"
                    >
                      <MessageCircle aria-hidden="true" className="size-4 text-gold" />
                      {pc.secretariat.whatsapp} ({pc.secretariat.whatsappNote})
                    </a>
                  </li>
                  <li>
                    <p className="font-semibold">
                      {pc.convener.name} <span className="font-normal text-mist">· {pc.convener.role}</span>
                    </p>
                    <a
                      href={telLink(pc.convener.phone)}
                      className="mt-1 flex items-center gap-2 text-mist hover:text-gold"
                    >
                      <Phone aria-hidden="true" className="size-4 text-gold" />
                      {pc.convener.phone}
                    </a>
                  </li>
                  <li>
                    <a
                      href={`mailto:${pc.email}`}
                      className="flex items-center gap-2 text-mist hover:text-gold"
                    >
                      <Mail aria-hidden="true" className="size-4 text-gold" />
                      {pc.email}
                    </a>
                  </li>
                </ul>
                <p className="mt-8 border-t border-white/10 pt-6 text-xs leading-relaxed text-mist">
                  NLBS 2027 · {event.date.display} · {event.venue.display}. {event.themeShort}.{" "}
                  {event.tagline}.
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </section>
      <OpenCalls />
      <CTASection />
      <FollowStrip />
    </>
  );
}
