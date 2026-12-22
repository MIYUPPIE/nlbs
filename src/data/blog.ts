import { contact, event } from "@/data/event";
import { pitchDates, pitchFees } from "@/data/pitch-arena";
import { applicantNote, pitchCriteria, talentCriteria } from "@/data/eligibility";
import { delegateClasses, discountedPrice, naira, pricingWindows } from "@/data/registration-plan";
import { registrationClosure } from "@/lib/registration-window";

/**
 * NLBS Blog (/blog): summit news. Every post is built from facts already in
 * src/data (event.ts, pitch-arena.ts, registration-plan.ts), so a post can
 * never disagree with the rest of the site. Newest first.
 *
 * To add a post: append an entry with a unique slug, an ISO date, and body
 * paragraphs. tests/blog.test.ts checks slugs, dates, order and links.
 */

export type BlogPost = {
  slug: string;
  title: string;
  /** ISO date published (Lagos). */
  date: string;
  dateDisplay: string;
  summary: string;
  tag: "Announcement" | "Pitch Arena" | "Registration";
  body: string[];
  cta?: { label: string; href: string };
};

const early = pricingWindows[0];
const mid = pricingWindows[1];
const late = pricingWindows[2];
const vip = delegateClasses[0];

export const blogPosts: BlogPost[] = [
  {
    slug: "official-eligibility-criteria-pitch-arena-talent-fund",
    title: "Official eligibility criteria: Startup Pitch Arena and Nigeria 2.0 Talent Fund",
    date: "2026-12-21",
    dateDisplay: "21 December 2026",
    summary:
      "Who can apply, what to submit and the key dates. Pitch Arena is for funding-ready startups; Talent Fund is for skills, jobs and business development at idea or early stage.",
    tag: "Announcement",
    body: [
      `${pitchCriteria.title}: ${pitchCriteria.forWhom} ${pitchCriteria.whoCanApply.join(" ")}`,
      `Not eligible: ${pitchCriteria.notEligible.join("; ")}. Submit ${pitchCriteria.submit.map((s) => s.toLowerCase()).join(", ")}. ${pitchCriteria.closes}`,
      `The Top 50 are announced on ${pitchDates.top50} by email and on the NLBS 2027 official channels, and must pay the ${pitchFees.exhibitionDisplay} Exhibition Fee by ${pitchDates.exhibitionFee}. ${pitchFees.deadlineRule}`,
      `${talentCriteria.title}: ${talentCriteria.forWhom} ${talentCriteria.target} Open to ${talentCriteria.whoCanApply[0].replace("Nigerian youth", "Nigerians")}: ${talentCriteria.whoCanApply[1].toLowerCase()}. ${talentCriteria.nysc}`,
      `Applications: ${talentCriteria.window} Shortlisting in February 2027, training and mentoring from March 2027, and the unveil and showcase at NLBS 2027 on ${pitchDates.live}. ${talentCriteria.fee}`,
      `${applicantNote.route}`,
    ],
    cta: { label: "Read the full criteria", href: "/eligibility" },
  },
  {
    slug: "startup-pitch-arena-applications-open",
    title: "NLBS 2027 Startup Pitch Arena: applications are open",
    date: "2026-12-09",
    dateDisplay: "9 December 2026",
    summary:
      "Not a prize competition: a marketplace for investment. The Top 50 startups exhibit and the Top 10 pitch live to investors on 15 March 2027.",
    tag: "Pitch Arena",
    body: [
      "The NLBS 2027 Startup Pitch Arena is where serious founders meet serious investors: in one room, on one stage, on one day.",
      `Applications are free and open now until ${pitchDates.deadline}. The Top 50 startups are announced on ${pitchDates.top50} and exhibit at ${event.venue.name}. From them, judges select the Top 10, announced on ${pitchDates.top10}, to pitch live on the main stage on ${pitchDates.live}: 5 minutes pitch and 5 minutes Q&A.`,
      `Startups registered with CAC, at least 6 months and no more than 5 years old, at pre-seed or seed stage, with a working product and early traction, seeking ₦10 million to ₦100 million, in one of eleven focus sectors, can apply (see the official eligibility criteria). The Top 50 pay a mandatory ${pitchFees.exhibitionDisplay} Exhibition Fee by ${pitchDates.exhibitionFee}, which covers a booth, a brochure profile and 2 Delegate Passes.`,
      "There are no cash prizes and no 1st, 2nd or 3rd positions. We do not sell dreams. We create access. Your prize is the investor in the room.",
    ],
    cta: { label: "Read the full brief and apply", href: "/startup-pitch" },
  },
  {
    slug: "early-bird-registration-20-percent-off",
    title: `Early bird registration: ${early.discountPercent}% off from 15 December`,
    date: "2026-12-09",
    dateDisplay: "9 December 2026",
    summary: `Delegate class prices stay the same. Register early for ${early.discountPercent}% off, or by mid February for ${mid.discountPercent}% off.`,
    tag: "Registration",
    body: [
      `Delegate classes and prices for ${event.name} stay as they are, from Standard to VIP. What changes is when you register.`,
      `${early.label}, ${early.period}: ${early.discountPercent}% off. ${mid.label}, ${mid.period}: ${mid.discountPercent}% off. ${late.label}, ${late.period}: full price.`,
      `For example, a ${vip.label} seat at ${vip.priceDisplay} is ${naira(discountedPrice(vip.price, early.discountPercent))} with the early bird discount. Registration closes at 11:59pm on ${registrationClosure.lastDay}, and there is no on-site registration.`,
    ],
    cta: { label: "Choose your class", href: "/register" },
  },
  {
    slug: "nlbs-2027-new-date-15-march",
    title: `NLBS 2027: the summit moves to ${event.date.display}`,
    date: "2026-12-09",
    dateDisplay: "9 December 2026",
    summary: `Nigeria 2.0 is now the ${event.name}, at ${event.venue.display}, with a new logo and the same theme.`,
    tag: "Announcement",
    body: [
      `The Nigeria Leadership Business Summit has a new date: ${event.date.display}, ${event.date.hoursDisplay} (${event.date.doorsDisplay.toLowerCase()}), at ${event.venue.name}, ${event.venue.address}.`,
      `The theme stays: ${event.theme}. The new NLBS 2027 logo carries our tagline: ${event.tagline}.`,
    ],
    cta: { label: "About the summit", href: "/about" },
  },
];

export const blogPostBySlug = (slug: string) => blogPosts.find((p) => p.slug === slug);

/** Share links for a post (no tracking scripts: plain share URLs). */
export function shareLinks(url: string, title: string): { label: string; href: string }[] {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "X", href: `https://x.com/intent/post?text=${t}&url=${u}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  ];
}

/** Where to follow NLBS: the social profiles in event.ts `contact.socials`, then email. */
export function followChannels(): { label: string; href: string }[] {
  return [
    ...contact.socials,
    ...(contact.email ? [{ label: "Email", href: `mailto:${contact.email}` }] : []),
  ];
}
