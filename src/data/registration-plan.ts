import type { IconName } from "@/components/ui/Icon";

/**
 * Delegate-facing parts of the convener's "Participants Registration + Event
 * Entry Plan" (latest/35996679-eabc-4da2-8a58-5780a6100ae9.jpeg). The QR code
 * goes by email, not WhatsApp as the plan drew it (convener, 29 Sep 2026).
 *
 * Internal parts stay off the site: badge colours and access zones, staffing,
 * equipment, tools, and the data captured for sponsors.
 */

export const registrationModel = {
  heading: "Choose your class. Get vetted to confirm your seat.",
  lead: "Delegate seats come in classes, each with a limited number of seats. A seat is confirmed only when it is vetted, and your seat number and entry QR code arrive by email.",
};

/**
 * Delegate classes (convener, 26 Nov 2026, "Nigeria 2.0 Delegate Tier
 * Distribution"; kept for 2027, convener 9 Dec 2026). Price in naira, the
 * full price before any registration discount (`pricingWindows` below); capacity = seats in the class. `open`: sold
 * on this site. Basic Entry Level is subsidised for youths and full. VVIP
 * guests are invited by the convener and are not sold here. The central
 * backend charges the same prices and stops selling a class when it is full
 * (config central.nlbs_registration.tiers; tests/registration-classes.test.ts
 * compares them).
 */
export type DelegateClass = {
  key: "vip" | "executive" | "business" | "standard" | "basic";
  label: string;
  price: number;
  priceDisplay: string;
  capacity: number;
  open: boolean;
};

export const delegateClasses: DelegateClass[] = [
  { key: "vip", label: "VIP", price: 250_000, priceDisplay: "₦250,000", capacity: 62, open: true },
  {
    key: "executive",
    label: "Executive Class",
    price: 200_000,
    priceDisplay: "₦200,000",
    capacity: 196,
    open: true,
  },
  {
    key: "business",
    label: "Business Class",
    price: 150_000,
    priceDisplay: "₦150,000",
    capacity: 351,
    open: true,
  },
  { key: "standard", label: "Standard", price: 100_000, priceDisplay: "₦100,000", capacity: 108, open: true },
  {
    key: "basic",
    label: "Basic Entry Level",
    price: 20_000,
    priceDisplay: "₦20,000",
    capacity: 252,
    open: false,
  },
];

export const openClassKeys = ["vip", "executive", "business", "standard"] as const;

/**
 * Registration pricing windows (convener, 9 Dec 2026): the class prices stay,
 * with 20% off for early bird registration (15 December 2026 to 14 January
 * 2027), 10% off for mid registration (15 January to 14 February 2027) and
 * full price for late registration (15 February to 10 March 2027, the last
 * day to register: src/lib/registration-window.ts).
 *
 * `untilIso` is the first Lagos day the window no longer applies (exclusive,
 * 00:00 WAT). The window is fixed by the date you register: anyone registering
 * before 15 December gets the early bird rate too. The central backend
 * charges the same (config central.nlbs_registration.pricing, keyed on the
 * registration's submitted_at); tests/registration-pricing.test.ts compares them.
 */
export type PricingWindow = {
  key: "early" | "mid" | "late";
  label: string;
  discountPercent: number;
  fromIso: string;
  untilIso: string;
  /** "15 December 2026 to 14 January 2027" */
  period: string;
};

/** Shown with the schedule on /register. */
export const pricingNote =
  "Class prices stay the same; the date you register sets your discount. The price on the payment step already includes it.";

export const pricingWindows: PricingWindow[] = [
  {
    key: "early",
    label: "Early bird registration",
    discountPercent: 20,
    fromIso: "2026-12-15",
    untilIso: "2027-01-15",
    period: "15 December 2026 to 14 January 2027",
  },
  {
    key: "mid",
    label: "Mid registration",
    discountPercent: 10,
    fromIso: "2027-01-15",
    untilIso: "2027-02-15",
    period: "15 January to 14 February 2027",
  },
  {
    key: "late",
    label: "Late registration",
    discountPercent: 0,
    fromIso: "2027-02-15",
    untilIso: "2027-03-11",
    period: "15 February to 10 March 2027",
  },
];

const lagosMidnight = (iso: string) => Date.parse(`${iso}T00:00:00+01:00`);

/** The pricing window for a registration made at `now` (ms). Before 15 Dec: early bird. After 10 Mar: late (registration is closed by then). */
export function pricingWindowAt(now: number): PricingWindow {
  return (
    pricingWindows.find((w) => now < lagosMidnight(w.untilIso)) ?? pricingWindows[pricingWindows.length - 1]
  );
}

/** Whole naira, rounded to the naira like the backend (kobo integer maths). */
export function discountedPrice(price: number, discountPercent: number): number {
  return Math.round((price * (100 - discountPercent)) / 100);
}

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export type ClassPrice = {
  price: number;
  priceDisplay: string;
  /** The full class price, when a discount applies. */
  fullPriceDisplay: string | null;
  window: PricingWindow;
};

/** What a class costs for someone registering at `now`. */
export function classPriceAt(c: Pick<DelegateClass, "price">, now: number): ClassPrice {
  const window = pricingWindowAt(now);
  const price = discountedPrice(c.price, window.discountPercent);
  return {
    price,
    priceDisplay: naira(price),
    fullPriceDisplay: window.discountPercent > 0 ? naira(c.price) : null,
    window,
  };
}

export const classPayment = {
  provider: "Paystack",
  confirmed:
    "Your seat is confirmed once you are vetted: your class, seat number and entry QR code arrive by email.",
  /** Short form of section 3 of the NLBS 2027 Terms & Conditions (convener, 18 Dec 2026). */
  refunds:
    "Cancel in writing only. No refund for no-shows or cancellations within 7 days of the summit. You can transfer your seat to a colleague up to 7 days before, with Secretariat approval.",
  basicFull: "Basic Entry Level (subsidised for youths) is full.",
};

export type EntryRoute = {
  category: string;
  how: string;
  approval: string;
  icon: IconName;
  /** Where this category starts, when it is not the form on /register. */
  action?: { label: string; href: string };
};

export const entryRoutes: EntryRoute[] = [
  {
    category: "Stakeholders & Sponsors",
    how: "VIP passes come with your partnership agreement. Your organisation sends us your delegates' names and emails.",
    approval: "Approved automatically",
    icon: "handshake",
    action: { label: "Partnership options", href: "/partners" },
  },
  {
    category: "Government",
    how: "Your protocol office sends the delegation list and the summit team creates your profiles.",
    approval: "Approved automatically",
    icon: "landmark",
  },
  {
    category: "Corporate C-Suite",
    how: "Register with the form on this page and choose your class. Tell us if a partner, chamber of commerce or bank nominated you.",
    approval: "Confirmed when vetted",
    icon: "briefcase",
  },
  {
    category: "Investors, DFIs & Tech",
    how: "Register with the form on this page and choose your class.",
    approval: "Confirmed when vetted",
    icon: "trending",
  },
  {
    category: "Media",
    how: "Request accreditation and present your press ID.",
    approval: "Vetted by the communications team",
    icon: "mic",
    action: { label: "Media accreditation", href: "/contact?topic=media" },
  },
];

/** What confirmed delegates receive, counted back from the summit day. */
export const preEventTimeline: { when: string; what: string; channel: string }[] = [
  {
    when: "When you are vetted",
    what: "Your class, seat number and entry QR code",
    channel: "Email",
  },
  { when: "7 days before", what: "Final details: parking, agenda and who you'll meet", channel: "Email" },
  { when: "2 days before", what: "The venue map and your QR code again", channel: "Email" },
  { when: "1 day before", what: "“See you tomorrow” reminder. ID required", channel: "SMS" },
];

/**
 * On the day. No registration-open time is published: the plan's documents
 * disagree (7:30, 8:00, 8:30 AM), and the convener asked for it to be removed.
 */
export const arrival = {
  dressCode: "Business formal or national dress",
  steps: [
    "Show your QR code on your phone, or give your name, at a check-in lane.",
    "Your badge prints in seconds and an usher directs you to the hall.",
  ],
  bring: ["Your QR code (in your confirmation email)", "A valid photo ID"],
  parking: "Use the Eko Hotel gate and show your confirmation message.",
  exhibitors: "Exhibitor and booth set-up staff use a separate lane with their own badges.",
  noOnSite: "There is no on-site registration. Only delegates with a vetted seat are admitted.",
};
