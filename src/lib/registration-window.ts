import { event } from "@/data/event";
import { shortlistPath } from "@/data/navigation";

/**
 * Summit registration (/register, the delegate invitation request).
 *
 * History: closed on 20 November 2026 (three days before the original date), reopened
 * for the December date (event.reschedule) and closed at the end of 7 December. On 9 December
 * 2026 the convener moved the summit to Monday 15 March 2027 (NLBS 2027) and
 * set the registration calendar: early bird from 15 December, mid from
 * 15 January, late from 15 February to 10 March 2027 (pricingWindows in
 * src/data/registration-plan.ts). Registration is open now and closes at
 * 00:00 on 11 March 2027, Lagos time (the end of 10 March).
 *
 * One switch for the whole site. The central backend refuses the
 * `registration` form from the same instant (central-backend
 * config/central.php `nlbs_registration.closes`), so a stale page cannot be
 * bypassed by posting directly. The Talent Fund 2027 intake has its own
 * window, 1 to 31 January 2027 (src/lib/talent-form.ts WINDOW).
 *
 * The site is a static export, so the open/closed state is fixed when it is
 * built (next.config.ts inlines the build time). RegistrationForm also checks
 * the visitor's clock, so a build made before the deadline swaps the form for
 * the closed notice once the deadline passes. build-cpanel.sh refuses to ship
 * a build whose /register state does not match the deadline.
 *
 * NEXT_PUBLIC_REGISTRATION_OVERRIDE=open|closed forces the state (e2e only;
 * build-cpanel.sh unsets it).
 */
export const registrationClosure = {
  /** 00:00 on 11 March 2027 in Lagos (WAT, UTC+1): open to the end of 10 March (11:59pm). Mirrors central-backend `nlbs_registration.closes`. */
  closesAt: "2027-03-11T00:00:00+01:00",
  lastDayIso: "2027-03-10",
  lastDay: "10 March 2027",
  closedIso: "2027-03-11",
  closed: "11 March 2027",
  title: "Registration is closed",
  body: `Registration for Nigeria 2.0, the ${event.name}, closed on 11 March 2027. Thank you to everyone who registered.`,
} as const;

export const closesAtMs = Date.parse(registrationClosure.closesAt);

export function isRegistrationOpen(override: string | undefined, now: number): boolean {
  if (override === "open") return true;
  if (override === "closed") return false;
  return now < closesAtMs;
}

/**
 * Baked in at build time: NEXT_PUBLIC_* and the build time (next.config.ts)
 * are inlined in server and client code alike, so server HTML and hydration agree.
 */
export const registrationOpen = isRegistrationOpen(
  process.env.NEXT_PUBLIC_REGISTRATION_OVERRIDE,
  Number(process.env.NEXT_PUBLIC_BUILD_TIME ?? Date.now()),
);

export type Cta = { label: string; shortLabel: string; href: string };

/** The site-wide primary call to action: registration while it is open, the shortlist once it closes. */
export function summitCta(open: boolean = registrationOpen): Cta {
  return open
    ? { label: "Register for the Summit", shortLabel: "Register", href: "/register" }
    : { label: "Check the Talent Fund shortlist", shortLabel: "Check the shortlist", href: shortlistPath };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Whole Lagos days left to register, counting today: 1 on 10 March 2027
 * (the last day), 0 from 00:00 on 11 March.
 */
export function registrationDaysLeft(now: number): number {
  if (now >= closesAtMs) return 0;
  return Math.ceil((closesAtMs - now) / DAY_MS);
}

/** "14 days left", "2 days left", "Last day to register", or null once closed. */
export function daysLeftLabel(days: number): string | null {
  if (days <= 0) return null;
  if (days === 1) return "Last day to register";
  return `${days} days left`;
}
