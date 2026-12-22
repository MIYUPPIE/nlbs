import { event } from "@/data/event";
import {
  cannotApply,
  eligibility as pitchEligibility,
  pitchContacts,
  pitchDates,
  pitchFees,
  talentFundFirst,
} from "@/data/pitch-arena";
import { talentApplication } from "@/data/talent-application";
import { shortlistMeta } from "@/data/talent-shortlist";

/**
 * NLBS 2027 Official Eligibility Criteria: Startup Pitch Arena and Nigeria 2.0
 * Talent Fund (convener, 21 Dec 2026), shown at /eligibility. Wording follows
 * the convener's text; only formatting changes (no dashes, "to" for ranges).
 *
 * Where the text disagrees with a later or more specific instruction, the site
 * follows the instruction and the difference is listed here:
 *  - Fee: the criteria say the Top 10 pay; the confirmed timeline the same day
 *    says the Top 50 pay the Exhibition Fee by 10 March 2027. The site shows the timeline.
 *  - NYSC: NYSC members can apply (criteria), as open applicants; NYSC is not a
 *    referral partner in the 2027 intake (convener, 18 Dec 2026).
 */
export const eligibilityPage = {
  title: "Official eligibility criteria",
  subtitle: "Startup Pitch Arena and Nigeria 2.0 Talent Fund",
  event: `${event.date.display}, ${event.venue.display}`,
  theme: event.theme,
} as const;

export const pitchCriteria = {
  title: "Top 10 Live Pitch Arena",
  forWhom: "For registered, early-stage startups seeking investor funding.",
  whoCanApply: pitchEligibility,
  notEligible: cannotApply,
  submit: [
    "A 2-minute pitch video",
    "Your CAC certificate",
    "Your pitch deck: 10 slides or fewer",
    "Your founding team profile",
  ],
  closes: `Applications close ${pitchDates.deadline} at ${pitchDates.deadlineTime}.`,
  finalists:
    "The Top 10 finalists pitch live to investors and judges on stage, and exhibit. The Top 50 exhibit at the Summit.",
  timeline: [
    {
      what: "Applications close (applying is free)",
      when: `${pitchDates.deadline}, ${pitchDates.deadlineTime}`,
    },
    {
      what: "Top 50 announced. Selected teams are notified by email and listed on the NLBS 2027 official channels.",
      when: pitchDates.top50,
    },
    {
      what: `Compulsory Exhibition Fee, ${pitchFees.exhibitionDisplay}, for the Top 50: the deadline to secure your exhibition stand`,
      when: pitchDates.exhibitionFee,
    },
    { what: "Top 10 pitch live at NLBS 2027", when: pitchDates.live },
  ],
  fee: `No application fee. The ${pitchFees.exhibitionDisplay} Exhibition Fee is paid only if you are selected for the Top 50.`,
  feeRule: pitchFees.deadlineRule,
} as const;

export const talentCriteria = {
  title: "Nigeria 2.0 Talent Fund: 2027 cohort",
  forWhom: "For young Nigerians to develop skills, register businesses and access jobs.",
  movement: "1 movement. 10,000 youth. 3 tracks: Skills, Jobs and Capital.",
  target: `Target: 10,000 youth. ${shortlistMeta.declared.toLocaleString("en-NG")} were shortlisted through NYSC and public open application in November 2026.`,
  whoCanApply: [
    "Nigerian youth aged 18 to 35",
    "Students, NYSC members, recent graduates, early-stage founders, artisans and creators",
    "You have a skill, an idea or an early-stage business, registered or unregistered",
    "You are willing to complete Talent Fund training, mentoring and business registration support",
  ],
  nysc: "NYSC members apply as open applicants: choose Open applicant (no referral) on the form.",
  priorityAreas: [
    "Skills monetisation",
    "Agriculture",
    "Technology",
    "Creative economy",
    "Vocational trades",
    "Digital freelancing",
    "SME and startup development",
    "Health",
  ],
  notEligible: [
    "Persons above 35 years (except mentors and coaches)",
    "Applicants seeking direct cash grants without a training and mentoring commitment",
    "Politically affiliated programmes",
  ],
  window: `${talentApplication.portalOpens} to ${talentApplication.deadline}, on the official Nigeria 2.0 Talent Fund portal.`,
  process: [
    { what: "Apply online", when: "1 to 31 January 2027" },
    { what: "Shortlisting", when: "February 2027" },
    { what: "Training and mentoring begin", when: "March 2027" },
    { what: "Unveil and showcase at NLBS 2027", when: `${pitchDates.live}, ${event.venue.name}` },
    {
      what: "Post-summit support: business registration, placement and Talent Fund benefits",
      when: "After the Summit",
    },
  ],
  fee: "No application fee. Shortlisted participants attend guided training at no cost.",
} as const;

export const applicantNote = {
  pitch: "Pitch Arena is for funding-ready startups.",
  talent: "Talent Fund is for skills, jobs and business development at idea or early stage.",
  route: talentFundFirst,
} as const;

export const eligibilityContacts = pitchContacts;
