/**
 * NLBS 2027 Startup Pitch Arena (convener's brief "NLBS 2027: STARTUP PITCH
 * ARENA COMPETITION", received 9 Dec 2026). Everything on /startup-pitch
 * comes from here. Wording follows the brief; only formatting changes (no
 * dashes, sentence case). The application form's rules live in
 * src/lib/pitch-form.ts and the central backend's PitchApplicationForm;
 * tests/pitch-arena.test.ts keeps the dates, fee and window in step.
 */

export const pitchArenaBrief = {
  title: "NLBS 2027 Startup Pitch Arena",
  intro: "The NLBS 2027 Startup Pitch Arena is not a prize competition. It is a marketplace for investment.",
  promise: "This is where serious founders meet serious investors: in one room, on one stage, on one day.",
  sayItAsItIs:
    "What matters most to a serious startup CEO is not winning a prize. It is securing an investor. That is what the Pitch Arena is built for.",
  highlights: [
    { value: "50", label: "Top 50 startups exhibit at the Summit" },
    { value: "10", label: "Top 10 pitch live on stage: 5 minutes pitch, 5 minutes Q&A" },
    { value: "800", label: "Delegates, investors, CEOs and national media in the room" },
  ],
  top10Recognition: "Top 10 finalists receive National Certificate Recognition and direct investor access.",
} as const;

/** Key dates. ISO for machines, display for people. */
export const pitchDates = {
  applicationsOpen: "Now",
  deadlineIso: "2027-02-28",
  deadline: "28 February 2027",
  top50Iso: "2027-03-05",
  top50: "5 March 2027",
  top10Iso: "2027-03-10",
  top10: "10 March 2027",
  liveIso: "2027-03-15",
  live: "Monday, 15 March 2027",
  noLate: "No late applications will be accepted after 28 February 2027.",
} as const;

export const keyDates: { milestone: string; date: string; iso?: string; highlight?: boolean }[] = [
  { milestone: "Applications open", date: pitchDates.applicationsOpen },
  { milestone: "Application deadline", date: pitchDates.deadline, iso: pitchDates.deadlineIso },
  {
    milestone: "Top 50 announcement and Exhibition Fee deadline",
    date: pitchDates.top50,
    iso: pitchDates.top50Iso,
  },
  { milestone: "Top 10 announcement", date: pitchDates.top10, iso: pitchDates.top10Iso },
  {
    milestone: "NLBS 2027 Pitch Arena live",
    date: pitchDates.live,
    iso: pitchDates.liveIso,
    highlight: true,
  },
];

export const focusSectors = [
  "Agritech / Food",
  "Fintech",
  "HealthTech",
  "EdTech / TalentTech",
  "AI / Data / Software",
  "Cybersecurity",
  "Climate / Energy / GreenTech",
  "Logistics / Mobility",
  "E-commerce / RetailTech",
  "Creative / MediaTech",
  "Manufacturing / Made-in-Nigeria",
] as const;

export type FocusSector = (typeof focusSectors)[number];

/** Who can apply: all six must be true. */
export const eligibility = [
  "Your startup is registered in Nigeria (CAC), or you are in the process of registration with proof of application.",
  "Your startup is between 0 and 5 years old.",
  "You have a product or service that is already built, not just an idea on paper. Minimum: a working prototype or MVP with evidence of testing.",
  "You have at least one paying customer, pilot user, or signed LOI / MOU, or clear evidence of market validation.",
  "Your Founder / CEO is available to attend NLBS 2027 in person on 15 March 2027 in Lagos, and to pitch live if selected for the Top 10.",
  "Your startup operates in one of our focus sectors.",
] as const;

export const cannotApply = [
  "Ideas with no prototype, no product and no market validation",
  "Startups that cannot attend in person on 15 March 2027",
  "Startups that refuse to exhibit or pay the Exhibition Fee",
] as const;

export const applySteps: { title: string; detail: string }[] = [
  {
    title: "Submit the application form",
    detail: "Complete the official NLBS 2027 Pitch Arena Application Form on this page.",
  },
  {
    title: "Screening",
    detail: "Our Screening Team reviews all applications for completeness, eligibility and investability.",
  },
  {
    title: "Top 50 selection",
    detail:
      "The Top 50 startups are selected to exhibit at NLBS 2027. All Top 50 must confirm and pay the Exhibition Fee.",
  },
  {
    title: "Top 10 selection",
    detail:
      "From the Top 50, judges select the Top 10 finalists on pitch video, traction and investability. The Top 10 pitch live on stage on 15 March 2027.",
  },
  {
    title: "Live pitch and judging",
    detail:
      "The Top 10 pitch live: 5 minutes pitch, 5 minutes Q&A. Judges score, deliberate and announce the Top 10 National Recognition on stage, the same day.",
  },
];

/** What the form asks for (step 1 of the brief). */
export const applicationAsks = [
  "Founder name(s), phone, WhatsApp, email",
  "Startup name, CAC number, website / socials",
  "Sector, the problem you solve, your solution, target market",
  "Business model: how you make money",
  "Traction: customers, revenue, pilots, partnerships",
  "Team: founders, team size, key roles",
  "Funding: how much raised, how much you are seeking, what you will use it for",
  "A 2-minute pitch video (a phone video is fine: clear audio, founder speaking)",
  "Your pitch deck as a PDF (up to 5 MB), covering the five areas below",
] as const;

/**
 * Convener, 18 Dec 2026: every startup in the Pitch Arena uploads a deck
 * covering these five areas. Keys and labels are mirrored by the backend
 * (PitchApplicationForm::DECK_AREAS); tests/pitch-arena.test.ts compares them.
 */
export const deckAreas = [
  { key: "problem", label: "Problem", detail: "The real, painful problem you solve, and for whom." },
  {
    key: "solution",
    label: "Solution, product or service",
    detail: "What you have built, how it works and why it beats the alternatives.",
  },
  {
    key: "traction",
    label: "Traction and customers",
    detail: "Customers, revenue, pilots, partnerships: proof, not plans.",
  },
  { key: "team", label: "Team", detail: "Founders, key roles, and why this team can execute." },
  {
    key: "investment",
    label: "Investment projection",
    detail: "How much you are raising, what it is for, and the growth and return it projects.",
  },
] as const;

export type DeckArea = (typeof deckAreas)[number]["key"];

/** Judging: scored out of 100. Weights must sum to 100 (tests/pitch-arena.test.ts). */
export const judgingCriteria: { title: string; weight: number; lookingFor: string }[] = [
  {
    title: "Problem and solution",
    weight: 20,
    lookingFor:
      "Is the problem real and painful? Is your solution clear, simple and better than the alternatives?",
  },
  {
    title: "Market and business model",
    weight: 20,
    lookingFor: "Who pays? How big is the market? How do you make money? Is it scalable?",
  },
  {
    title: "Traction and validation",
    weight: 25,
    lookingFor: "Do you have real customers, revenue, pilots or partnerships? Not just ideas: proof.",
  },
  {
    title: "Team and execution",
    weight: 20,
    lookingFor: "Can this team execute? Do you have the skills, experience and commitment to build?",
  },
  {
    title: "Investment readiness and impact",
    weight: 15,
    lookingFor:
      "Are you ready for investment? Is your ask clear? What jobs and impact will you create for Nigeria 2.0?",
  },
];

export const judgingRules = [
  "The judges' decision is final.",
  "No judge will vote on a startup in which they have a financial interest.",
  "The Pitch Arena Title Sponsor cannot be a voting judge if they have a startup in the Top 10, to avoid conflict of interest.",
] as const;

export const pitchFees = {
  application: "Free",
  exhibition: 250_000,
  exhibitionDisplay: "₦250,000",
  exhibitionWho: "Top 50 only, mandatory. No exceptions.",
  covers: [
    "1 exhibition booth space at NLBS 2027 (shared / standard allocation for the Top 50)",
    "Your startup profile in the Official Summit Brochure",
    "2 Delegate Passes for the Founder / CEO",
    "Access to all sessions, the exhibition and the investor meet and greet",
  ],
  warning:
    "Failure to pay the Exhibition Fee, or failure to prepare for the exhibition, means automatic disqualification. It is a sign of non-investment readiness. If you cannot invest ₦250,000 in exhibiting your own business, investors will not trust you with ₦5,000,000.",
} as const;

export const benefitsTop50 = [
  "Exhibit at Eko Convention Centre in front of 800 delegates: Governors, Ministers, CEOs, Investors, Diplomats and Media",
  "Your startup profile in the Official Summit Brochure, shared with all delegates, plus a digital version after the summit",
  "Access to the Investor and Founder Meet and Greet after the Pitch Arena: private, structured networking with investors",
  "Your profile shared with attending investors before the Summit, so they can request meetings with you",
  "National media exposure: photos, video and post-event coverage",
  "Networking with fellow founders, corporates and partners",
] as const;

export const benefitsTop10: { title: string; detail: string }[] = [
  {
    title: "Live pitch on the main stage",
    detail: "5 minutes pitch and 5 minutes Q&A, in front of 800 delegates and investors.",
  },
  {
    title: "Priority investor matching",
    detail:
      "Your pitch deck and profile shared directly with attending investors and investor delegations. Investors can request 1-on-1 meetings with you after the pitch.",
  },
  {
    title: "Investor Q&A access",
    detail:
      "Direct feedback from judges and investors on your business, your ask and your investment readiness.",
  },
  {
    title: "National Certificate Recognition",
    detail: "A Top 10 Finalist Certificate of National Recognition, presented on stage at NLBS 2027.",
  },
  {
    title: "Mentorship",
    detail: "Priority access to NLBS 2027 mentors and judges for post-summit follow-up.",
  },
  {
    title: "First right of consideration",
    detail: "For the NLBS 2028 Pitch Arena Alumni showcase and future NLBS investment forums.",
  },
];

export const noPrizes = {
  title: "No cash prizes. No 1st, 2nd or 3rd prize positions.",
  line: "We do not sell dreams. We create access. Your prize is the investor in the room.",
} as const;

export const expectations = [
  "Be on time. Be prepared. Be professional.",
  "Bring your product, demo, samples or prototype to your booth. Do not come with only flyers.",
  "Your Founder / CEO must pitch. No proxy pitching.",
  "Bring a clear investment ask: how much are you raising, for what, and what will it return?",
  "Be ready for hard questions from judges and investors. That is the point.",
  "Respect the time: 5 minutes pitch, no extension. If you cannot pitch in 5 minutes, you are not ready.",
] as const;

/** Pitch Arena contacts (the brief's "Questions? Contact the Secretariat"). */
export const pitchContacts = {
  secretariat: {
    name: "Toyin Ogunbi",
    role: "Secretariat",
    phone: "+234 913 023 7409",
    whatsapp: "+234 909 159 9876",
    whatsappNote: "WhatsApp only",
  },
  convener: { name: "Dr. Wale Busari", role: "Convener", phone: "+234 803 231 5349" },
  email: "info@nlbs.com.ng",
} as const;

/** wa.me link for a Nigerian number written "+234 909 159 9876". */
export const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;
export const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
