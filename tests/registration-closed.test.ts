/**
 * Delegate registration window. The summit moved to 15 March 2027 (convener,
 * 9 Dec 2026); registration is open and closes at the end of 10 March 2027
 * (00:00 on 11 March, Lagos). Guards: one switch with one deadline; every site-wide "Register"
 * button follows it; the deploy script refuses a /register that does not
 * match the deadline; the Talent Fund application stays closed; the homepage
 * carries the shortlist straight after the hero.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { event } from "@/data/event";
import { shortlistPath } from "@/data/navigation";
import {
  closesAtMs,
  daysLeftLabel,
  isRegistrationOpen,
  registrationClosure,
  registrationDaysLeft,
  summitCta,
} from "@/lib/registration-window";
import { applicationWindow } from "@/lib/talent-form";

const ROOT = join(__dirname, "..");
const read = (f: string) => readFileSync(join(ROOT, f), "utf8");
const lagos = (iso: string) => Date.parse(`${iso}+01:00`);
const DAY = 24 * 60 * 60 * 1000;

describe("registration window", () => {
  it("is open now (9 Dec 2026, summit moved to 15 Mar 2027) and up to the last second of 10 Mar 2027 in Lagos", () => {
    expect(isRegistrationOpen(undefined, lagos("2026-12-09T12:00:00"))).toBe(true);
    expect(isRegistrationOpen(undefined, lagos("2026-12-15T00:00:00"))).toBe(true);
    expect(isRegistrationOpen(undefined, lagos("2027-03-10T23:59:59"))).toBe(true);
  });

  it("closes at 00:00 on 11 Mar 2027 in Lagos (23:00 UTC on 10 Mar) and stays closed", () => {
    expect(closesAtMs).toBe(Date.parse("2027-03-10T23:00:00Z"));
    expect(isRegistrationOpen(undefined, lagos("2027-03-11T00:00:00"))).toBe(false);
    expect(isRegistrationOpen(undefined, lagos("2027-03-15T09:00:00"))).toBe(false);
    expect(isRegistrationOpen("", lagos("2027-06-01T00:00:00"))).toBe(false);
  });

  it("closes four days before the summit (event.ts): late registration ends 10 Mar, convener 9 Dec 2026", () => {
    expect(lagos(`${event.date.iso}T00:00:00`) - closesAtMs).toBe(4 * DAY);
  });

  it("only the exact override values force it", () => {
    const after = lagos("2027-03-12T12:00:00");
    const before = lagos("2027-01-05T12:00:00");
    expect(isRegistrationOpen("open", after)).toBe(true);
    expect(isRegistrationOpen("closed", before)).toBe(false);
    expect(isRegistrationOpen("yes", before)).toBe(true);
    expect(isRegistrationOpen("yes", after)).toBe(false);
  });

  it("states the dates the pages print", () => {
    expect(registrationClosure.lastDayIso).toBe("2027-03-10");
    expect(registrationClosure.lastDay).toBe("10 March 2027");
    expect(registrationClosure.closedIso).toBe("2027-03-11");
    expect(registrationClosure.closed).toBe("11 March 2027");
    expect(registrationClosure.body).toContain("11 March 2027");
    expect(registrationClosure.body).toContain(event.name);
  });

  const PHP = "../central-backend/services/api/config/central.php";
  it.skipIf(!existsSync(join(ROOT, PHP)))("matches the central backend deadline", () => {
    const php = read(PHP);
    expect(php).toMatch(/'nlbs_registration' => \[\s*'closes' => '2027-03-11 00:00:00'/);
  });

  it("points the site-wide button at the form while open and the shortlist once closed", () => {
    expect(summitCta(false)).toEqual({
      label: "Check the Talent Fund shortlist",
      shortLabel: "Check the shortlist",
      href: shortlistPath,
    });
    expect(summitCta(true).href).toBe("/register");
  });

  it("the build pins 'now' so server HTML and hydration agree", () => {
    expect(read("next.config.ts")).toMatch(
      /NEXT_PUBLIC_BUILD_TIME: \(process\.env\.NEXT_PUBLIC_BUILD_TIME \?\?= String\(Date\.now\(\)\)\)/,
    );
    expect(read("src/lib/registration-window.ts")).toContain("process.env.NEXT_PUBLIC_BUILD_TIME");
  });

  it("a stale open build swaps the form for the closed notice on the visitor's clock", () => {
    const form = read("src/components/forms/RegistrationForm.tsx");
    expect(form).toContain("Date.now() >= closesAtMs");
    expect(form).toContain('data-registration="closed"');
  });

  it("production builds never carry the override and must match the deadline", () => {
    expect(read(".env.production")).not.toMatch(/REGISTRATION_OVERRIDE/);
    const sh = read("scripts/build-cpanel.sh");
    expect(sh).toMatch(/unset [^\n]*NEXT_PUBLIC_REGISTRATION_OVERRIDE/);
    expect(sh).toContain('data-registration="closed"');
    expect(sh).toContain('data-registration="open"');
    // The script reads closesAt with this sed pattern; keep the source line in that shape.
    expect(read("src/lib/registration-window.ts")).toMatch(/^ *closesAt: "2027-03-11T00:00:00\+01:00",$/m);
  });

  it("the e2e closed build forces it closed", () => {
    const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    expect(pkg.scripts["build:e2e:closed"]).toContain("NEXT_PUBLIC_REGISTRATION_OVERRIDE=closed");
    expect(pkg.scripts["build:e2e"]).toContain("NEXT_PUBLIC_REGISTRATION_OVERRIDE=open");
  });
});

describe("every Register button follows the switch", () => {
  it.each([
    "src/components/layout/Header.tsx",
    "src/components/layout/Footer.tsx",
    "src/components/hero/Hero.tsx",
    "src/components/sections/CTASection.tsx",
    "src/app/not-found.tsx",
  ])("%s", (f) => {
    const src = read(f);
    expect(src).toContain("summitCta");
    expect(src).not.toMatch(/href="\/register/);
    expect(src).not.toMatch(/>\s*Register( for the Summit)?\s*</);
  });

  it.each([
    "src/app/investment/page.tsx",
    "src/app/startup-pitch/page.tsx",
    "src/components/sections/StartupPitchSection.tsx",
  ])("%s only links to /register while it is open", (f) => {
    for (const line of read(f)
      .split("\n")
      .filter((l) => l.includes('"/register'))) {
      expect(line, f).toMatch(/registrationOpen \?/);
    }
  });

  it("/register renders the closed notice instead of the form when closed", () => {
    const page = read("src/app/register/page.tsx");
    expect(page).toMatch(/registrationOpen \? <OpenRegistration \/> : <ClosedRegistration \/>/);
    expect(page).toContain('data-registration="closed"');
    expect(page).toContain('data-registration="open"');
    // The form lives only in the open branch.
    const closed = page.slice(
      page.indexOf("function ClosedRegistration"),
      page.indexOf("function OpenRegistration"),
    );
    expect(closed).not.toContain("RegistrationForm");
  });
});

describe("talent fund application", () => {
  it("after the 2026 intake closed, waits for the 2027 intake (1 to 31 January 2027, Lagos)", () => {
    expect(applicationWindow(Date.parse("2026-11-20T09:00:00+01:00"))).toBe("upcoming");
    expect(applicationWindow(Date.parse("2027-01-01T00:00:00+01:00"))).toBe("open");
    expect(applicationWindow(Date.parse("2027-02-01T00:00:00+01:00"))).toBe("closed");
  });
});

describe("days left to register (Lagos days, counting today)", () => {
  it.each([
    ["2026-12-09T12:00:00", 92, "92 days left"],
    ["2027-03-09T00:00:00", 2, "2 days left"],
    ["2027-03-09T23:59:59", 2, "2 days left"],
    ["2027-03-10T00:00:00", 1, "Last day to register"],
    ["2027-03-10T23:59:59", 1, "Last day to register"],
    ["2027-03-11T00:00:00", 0, null],
    ["2027-03-15T09:00:00", 0, null],
  ])("%s Lagos -> %i (%s)", (at, days, label) => {
    expect(registrationDaysLeft(lagos(at))).toBe(days);
    expect(daysLeftLabel(days)).toBe(label);
  });
});

describe("homepage", () => {
  it("puts registration straight after the hero, then the Talent Fund 2027 intake, then the shortlist", () => {
    const page = read("src/app/page.tsx");
    expect(page).toMatch(
      /<Hero \/>\s*<RegistrationSection \/>\s*<TalentIntakeSection \/>\s*<ShortlistSection \/>/,
    );
  });

  it("the talent intake section and the open-calls cards drop out once their windows close", () => {
    expect(read("src/components/sections/TalentIntakeSection.tsx")).toContain(
      "if (!talentIntakeListed) return null;",
    );
    const calls = read("src/components/sections/OpenCalls.tsx");
    expect(calls).toContain("if (!registrationOpen && !showTalent) return null;");
    expect(calls).toContain("{registrationOpen && (");
    expect(read("src/components/talent/TalentCountdown.tsx")).toContain(
      'if (value?.status === "closed") return null;',
    );
  });

  it("delegate registration and the talent intake are offered on the inner pages", () => {
    for (const route of [
      "about",
      "blog",
      "faq",
      "programme",
      "speakers",
      "exhibition",
      "investment",
      "startup-pitch",
    ]) {
      expect(read(`src/app/${route}/page.tsx`), route).toContain("<OpenCalls />");
    }
    // These already carry the talent countdown, so only the registration card is added.
    for (const route of ["talent", "eligibility"]) {
      expect(read(`src/app/${route}/page.tsx`), route).toContain("<OpenCalls talent={false} />");
    }
    expect(read("src/components/talent/TalentIntakeNotice.tsx")).toContain("<TalentCountdown");
    expect(read("src/app/eligibility/page.tsx")).toContain("<TalentCountdown");
  });

  it("the registration section only renders while registration is open", () => {
    const section = read("src/components/sections/RegistrationSection.tsx");
    expect(section).toContain("if (!registrationOpen) return null;");
    expect(section).toContain('id="register"');
    expect(section).toContain("<RegistrationDaysLeft");
    expect(section).toContain("/register?type=");
  });

  it("the hero shows the deadline under its buttons while open, above the new-date notice", () => {
    const hero = read("src/components/hero/Hero.tsx");
    expect(hero).toMatch(/registrationOpen && \(/);
    expect(hero.indexOf("hero-registration-deadline")).toBeLessThan(hero.indexOf("<NewDateNotice"));
    expect(hero.indexOf("summitCta().label")).toBeLessThan(hero.indexOf("<NewDateNotice"));
  });

  it("days-left renders nothing on the server, so the static HTML never shows a stale count", () => {
    const c = read("src/components/sections/RegistrationDaysLeft.tsx");
    expect(c).toMatch(/useSyncExternalStore\([\s\S]*\(\) => null,\s*\)/);
  });

  it("shows the shortlist, and once closed the hero button scrolls to it", () => {
    const section = read("src/components/sections/ShortlistSection.tsx");
    expect(section).toContain('id="shortlist"');
    expect(section).toContain("<ShortlistFinder />");
    expect(read("src/components/hero/Hero.tsx")).toContain('"#shortlist"');
  });
});
