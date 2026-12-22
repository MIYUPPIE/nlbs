import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { applicantNote, pitchCriteria, talentCriteria } from "@/data/eligibility";
import { footerSecondaryNav, mobileNav } from "@/data/navigation";
import { pitchDates, pitchFees } from "@/data/pitch-arena";
import { shortlistMeta } from "@/data/talent-shortlist";
import {
  COMMIT_TRAINING_REQUIRED,
  INTAKE_REFERRAL_OPTIONS,
  talentApplicationSchema,
} from "@/lib/talent-form";
import { validSkills } from "./talent-form.test";

/** NLBS 2027 Official Eligibility Criteria at /eligibility (convener, 21 Dec 2026). */
const ROOT = join(__dirname, "..");
const PHP_TALENT = join(ROOT, "../central-backend/services/api/app/Forms/Nlbs/TalentApplicationForm.php");

describe("Talent Fund 2027 cohort", () => {
  it("states the convener's facts", () => {
    expect(talentCriteria.whoCanApply[0]).toBe("Nigerian youth aged 18 to 35");
    expect(talentCriteria.whoCanApply.join(" ")).toMatch(/NYSC members/);
    expect(talentCriteria.target).toContain(shortlistMeta.declared.toLocaleString("en-NG"));
    expect(shortlistMeta.declared).toBe(1867);
    expect(talentCriteria.priorityAreas).toHaveLength(8);
    expect(talentCriteria.notEligible).toHaveLength(3);
    expect(talentCriteria.window).toBe(
      "1 January 2027 to 31 January 2027, on the official Nigeria 2.0 Talent Fund portal.",
    );
    expect(talentCriteria.process.map((p) => p.when)).toEqual([
      "1 to 31 January 2027",
      "February 2027",
      "March 2027",
      `${pitchDates.live}, Eko Convention Centre`,
      "After the Summit",
    ]);
    expect(talentCriteria.fee).toMatch(/^No application fee/);
  });

  it("NYSC members apply as open applicants, which the form offers", () => {
    expect(talentCriteria.nysc).toMatch(/Open applicant \(no referral\)/);
    expect(INTAKE_REFERRAL_OPTIONS.map((o) => o.label)).toContain("Open applicant (no referral)");
  });

  it("the training and mentoring commitment is required (no direct cash grant without it)", () => {
    expect(talentApplicationSchema.safeParse(validSkills).success).toBe(true);
    const r = talentApplicationSchema.safeParse({ ...validSkills, commitTraining: false });
    expect(r.success).toBe(false);
    expect(r.error?.issues.find((i) => i.path[0] === "commitTraining")?.message).toBe(
      COMMIT_TRAINING_REQUIRED,
    );
  });

  it.skipIf(!existsSync(PHP_TALENT))("the backend asks browsers for the same commitment", () => {
    const php = readFileSync(PHP_TALENT, "utf8");
    expect(php).toContain("'commitTraining' => ['required', 'accepted']");
    expect(php).toContain(COMMIT_TRAINING_REQUIRED);
  });
});

describe("Pitch Arena section", () => {
  it("follows the confirmed timeline: the Top 50 pay by 10 March 2027", () => {
    expect(pitchCriteria.timeline.map((t) => t.when)).toEqual([
      "28 February 2027, 11:59 PM WAT",
      "5 March 2027",
      "10 March 2027",
      pitchDates.live,
    ]);
    expect(pitchCriteria.fee).toContain("Top 50");
    expect(pitchCriteria.fee).not.toContain("Top 10");
    expect(pitchCriteria.feeRule).toBe(pitchFees.deadlineRule);
    expect(pitchCriteria.submit).toContain("Your pitch deck: 10 slides or fewer");
    expect(pitchCriteria.submit).toContain("Your CAC certificate");
  });

  it("routes unregistered or pre-revenue founders to the Talent Fund", () => {
    expect(applicantNote.route).toMatch(/apply for the Nigeria 2.0 Talent Fund first/);
  });
});

describe("the page", () => {
  it("is linked from the footer and the mobile menu, and from the Pitch Arena page", () => {
    expect(footerSecondaryNav.some((l) => l.href === "/eligibility")).toBe(true);
    expect(mobileNav.some((l) => l.href === "/eligibility")).toBe(true);
    expect(readFileSync(join(ROOT, "src/app/startup-pitch/page.tsx"), "utf8")).toContain(
      'href="/eligibility"',
    );
  });

  it("has no em or en dashes", () => {
    for (const f of ["src/data/eligibility.ts", "src/app/eligibility/page.tsx"])
      expect(readFileSync(join(ROOT, f), "utf8"), f).not.toMatch(/[–—]/);
  });
});
