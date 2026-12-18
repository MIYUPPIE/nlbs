/**
 * Single source of truth for verified event facts.
 *
 * CONTENT RULE: only facts confirmed in the build brief or the convener's own
 * documents (latest/1.md, 2.md, the event flyer) live here. Where a document
 * contradicts the brief, the brief wins. Targets are targets. Never convert a
 * target into an achievement. Anything unconfirmed is `null`.
 */

export const event = {
  shortName: "Nigeria 2.0",
  /** Edition year. Convener, 9 Dec 2026: the summit moved to 15 March 2027 and is now NLBS 2027. */
  year: 2027,
  name: "Nigeria Leadership Business Summit 2027",
  fullName: "Nigeria 2.0 Nigeria Leadership Business Summit 2027",
  edition: "2027 Edition",
  theme: "Nigeria 2.0: Unlocking Capital, Talent & Technology for a Resilient Economy",
  themeShort: "Unlocking Capital, Talent & Technology for a Resilient Economy",
  /** As printed on the 2027 logo. */
  tagline: "Invest in People, Invest in Possibilities",
  convener: "HBC Business Help",
  date: {
    /** ISO calendar date. Moved from Thursday 10 December 2026 (see `reschedule`). */
    iso: "2027-03-15",
    display: "Monday, 15 March 2027",
    short: "15 Mar 2027",
    timeZone: "Africa/Lagos",
    /** Start and end, local. Pitch Arena brief (9 Dec 2026): "9:00AM - 6:30PM, Doors Open 8:00AM". */
    startTime: "09:00",
    startDisplay: "9:00 AM WAT",
    endTime: "18:30",
    endDisplay: "6:30 PM WAT",
    hoursDisplay: "9:00 AM to 6:30 PM WAT",
    doorsDisplay: "Doors open 8:00 AM",
  },
  /**
   * Convener's update of 9 Dec 2026: "New date fixed: 15th March, 2027 ...
   * work has started focusing on 15th March 2027". The summit moved from
   * Thursday 10 December 2026 (itself moved from 23 November), same venue.
   * Validity keeps the rule the convener set at the last move: paid seats and
   * Talent Fund selections carry over to the new date.
   */
  reschedule: {
    previousIso: "2026-12-10",
    previousDisplay: "Thursday, 10 December 2026",
    previousShort: "10 Dec 2026",
    label: "New date",
    tagline: "Now NLBS 2027. Same venue, more time to prepare.",
    validity: "Your Talent Fund selection or paid seat remains valid. Save the new date.",
  },
  venue: {
    name: "Eko Convention Centre",
    city: "Lagos",
    country: "Nigeria",
    display: "Eko Convention Centre, Lagos",
    address: "Eko Hotels & Suites, Victoria Island, Lagos",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Eko+Convention+Centre+Lagos+Nigeria",
  },
  previousEdition: {
    year: 2025,
    theme: "Leadership Beyond the Norm",
  },
  description:
    "Nigeria 2.0 brings together leaders, investors, businesses, policymakers, innovators and talent to unlock capital, talent and technology for a resilient Nigerian economy.",
  heroSupport:
    "Nigeria's business, investment and leadership community convenes to build practical pathways for capital, talent and technology to drive the country's next phase of economic growth.",
} as const;

export type SocialNetwork = "facebook" | "x" | "instagram" | "linkedin" | "youtube" | "tiktok" | "whatsapp";

/**
 * Contact details from the convener's documents (2.md footer, event flyer,
 * FAQ Q99, the Talent Fund update of Dec 2026).
 *
 * `socials`: the convener asked (18 Dec 2026) for the social icons on the home
 * page, the blog and every strategic page. No NLBS-only profile URL has been
 * supplied, so these are the organiser's own profiles exactly as HBC Business
 * Help publishes them on hbcbusinesshelp.com (header and footer), plus the
 * Secretariat's WhatsApp line (Toyin Ogunbi, "WhatsApp only"). Add Instagram,
 * LinkedIn, YouTube or TikTok here when the convener sends the full URLs:
 * every icon row on the site (src/components/ui/SocialLinks.tsx) picks them up.
 */
export const contact: {
  email: string | null;
  phone: string | null;
  socialHandle: string | null;
  secretariat: string | null;
  socials: { network: SocialNetwork; label: string; href: string }[];
} = {
  email: "info@nlbs.com.ng",
  phone: "+234 803 231 5349",
  socialHandle: "@Nigeria20Summit",
  secretariat: "5 Oremeji Oyo Road, Mokola, Ibadan, Oyo State. Lagos office by appointment.",
  socials: [
    { network: "facebook", label: "Facebook", href: "https://www.facebook.com/hbcnigeria" },
    { network: "x", label: "X (Twitter)", href: "https://x.com/hbcnigeria" },
    { network: "whatsapp", label: "WhatsApp the Secretariat", href: "https://wa.me/2349091599876" },
  ],
};

export type StatKind = "expected" | "target";

export type Stat = {
  id: string;
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  /** Every figure is a projection. The UI prints this as a text badge. */
  kind: StatKind;
  note: string;
};

export const stats: Stat[] = [
  {
    id: "delegates",
    value: 800,
    suffix: "+",
    label: "Expected Delegates",
    kind: "expected",
    note: "Leaders from government, business, investment and talent.",
  },
  {
    id: "investment",
    value: 50,
    prefix: "$",
    suffix: "M+",
    label: "Target Investment Commitments",
    kind: "target",
    note: "The capital the summit is working to mobilise.",
  },
  {
    id: "talent",
    value: 10000,
    label: "Youth Talent Fund Target",
    kind: "target",
    note: "Young Nigerians the Nigeria 2.0 Talent Fund aims to reach.",
  },
  {
    id: "meetings",
    value: 200,
    suffix: "+",
    label: "Target B2B & B2G Meetings",
    kind: "target",
    note: "Structured business and government deal meetings.",
  },
];

export const statById = (id: string): Stat => {
  const stat = stats.find((s) => s.id === id);
  if (!stat) throw new Error(`Unknown stat: ${id}`);
  return stat;
};

export const formatStat = (stat: Stat, value = stat.value): string =>
  `${stat.prefix ?? ""}${value.toLocaleString("en-US")}${stat.suffix ?? ""}`;
