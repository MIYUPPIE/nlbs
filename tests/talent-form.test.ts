import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { talentApplication } from "@/data/talent-application";
import {
  applicationWindow,
  windowCountdown,
  WINDOW_CLOSES_MS,
  WINDOW_OPENS_MS,
  band,
  base64Bytes,
  countWords,
  eligibility,
  NIGERIAN_STATES,
  normalizeNigerianMobile,
  normalizeNyscCallUp,
  normalizeNyscStateCode,
  screen,
  stripOtherTracks,
  talentApplicationSchema,
  type TalentApplication,
  WINDOW,
  conditionalErrors,
  INTAKE,
  INTAKE_REFERRAL_ERROR,
  INTAKE_REFERRAL_OPTIONS,
  INTAKE_UNIVERSITY_ERROR,
  universityFromQuery,
} from "@/lib/talent-form";
import { prepare } from "@/lib/outgoing";

const PDF_B64 = Buffer.from("%PDF-1.4\n%fake cv\n").toString("base64");

export const validSkills = {
  fullName: "Amaka Obi",
  whatsapp: "0803 123 4567",
  email: "amaka@example.com",
  state: "Lagos",
  ageBand: "18-24",
  referral: "University",
  university: "funaab",
  referralPartner: "",
  track: "Skills",
  skillLevel: "Beginner - I am learning",
  problem: "Smallholder farmers in Kano lose 30% of harvests because they cannot reach cold storage.",
  videoUrl: "https://youtu.be/abc123",
  skill: "Data Analytics",
  cv: null,
  portfolioUrl: "",
  businessName: "",
  cacStatus: "",
  monthlyRevenue: "",
  available: "Yes",
  priorSupport: "No",
  priorSupportFrom: "",
  devices: "I have smartphone only",
  pitch:
    "I teach myself every night after work and I finish what I start. Give me the tools and I will build solutions.",
  consent: true,
  commitTraining: true,
  acceptTerms: true,
  website: "",
};

const errs = (input: unknown) => {
  const r = talentApplicationSchema.safeParse(input);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
};

describe("normalizeNigerianMobile", () => {
  it.each([
    ["0803 123 4567", "+2348031234567"],
    ["08031234567", "+2348031234567"],
    ["+234 803 123 4567", "+2348031234567"],
    ["2348031234567", "+2348031234567"],
    ["0701-234-5678", "+2347012345678"],
    ["09112345678", "+2349112345678"],
  ])("%s → %s", (input, out) => expect(normalizeNigerianMobile(input)).toBe(out));

  it.each(["0603 123 4567", "0803123456", "+44 7700 900123", "080312345678", "phone"])(
    "rejects %s",
    (input) => expect(normalizeNigerianMobile(input)).toBeNull(),
  );
});

describe("helpers", () => {
  it("countWords", () => {
    expect(countWords("  one two\nthree  ")).toBe(3);
    expect(countWords("")).toBe(0);
  });
  it("base64Bytes", () => expect(base64Bytes(Buffer.from("hello").toString("base64"))).toBe(5));
  it("lists 36 states plus the FCT", () => expect(NIGERIAN_STATES).toHaveLength(37));
});

describe("talentApplicationSchema", () => {
  it("accepts a complete Skills application", () => {
    expect(errs(validSkills)).toEqual({});
  });

  it("requires every Section 1 and Section 3 field", () => {
    const e = errs({});
    for (const f of [
      "fullName",
      "whatsapp",
      "email",
      "state",
      "ageBand",
      "referral",
      "track",
      "skillLevel",
      "problem",
      "videoUrl",
      "available",
      "priorSupport",
      "devices",
      "pitch",
      "consent",
      "acceptTerms",
    ])
      expect(e[f], f).toBeTruthy();
  });

  it("caps the problem statement at 150 characters", () => {
    expect(errs({ ...validSkills, problem: "x".repeat(151) }).problem).toMatch(/150/);
  });

  it("caps the pitch at 30 words", () => {
    expect(errs({ ...validSkills, pitch: Array(31).fill("word").join(" ") }).pitch).toMatch(/30 words/);
    expect(errs({ ...validSkills, pitch: Array(30).fill("word").join(" ") }).pitch).toBeUndefined();
  });

  it("requires a real link for the video", () => {
    expect(errs({ ...validSkills, videoUrl: "my video" }).videoUrl).toMatch(/https/);
  });

  it("requires the partner name for Platinum Partner referrals", () => {
    expect(errs({ ...validSkills, referral: "Platinum Partner" }).referralPartner).toBeTruthy();
  });

  it("requires who gave prior support when answered yes", () => {
    expect(errs({ ...validSkills, priorSupport: "Yes" }).priorSupportFrom).toBeTruthy();
  });

  it("Skills track needs a skill", () => {
    expect(errs({ ...validSkills, skill: "" }).skill).toBeTruthy();
  });

  it("Jobs track needs a PDF CV and a portfolio link", () => {
    const e = errs({ ...validSkills, track: "Jobs" });
    expect(e.cv).toBeTruthy();
    expect(e.portfolioUrl).toBeTruthy();
    const ok = {
      ...validSkills,
      track: "Jobs",
      cv: { name: "cv.pdf", type: "application/pdf", size: 20, data: PDF_B64 },
      portfolioUrl: "https://linkedin.com/in/amaka",
    };
    expect(errs(ok)).toEqual({});
  });

  it("rejects a CV that is not really a PDF or is too large", () => {
    const base = { ...validSkills, track: "Jobs", portfolioUrl: "https://a.b" };
    const notPdf = Buffer.from("MZ executable").toString("base64");
    expect(
      errs({ ...base, cv: { name: "cv.pdf", type: "application/pdf", size: 10, data: notPdf } }).cv,
    ).toMatch(/PDF/);
    expect(
      errs({ ...base, cv: { name: "cv.docx", type: "application/msword", size: 10, data: PDF_B64 } }).cv,
    ).toMatch(/PDF/);
    expect(
      errs({ ...base, cv: { name: "cv.pdf", type: "application/pdf", size: 3_000_000, data: PDF_B64 } }).cv,
    ).toMatch(/2 MB/);
  });

  it("Capital track needs business name, CAC status and revenue", () => {
    const e = errs({ ...validSkills, track: "Capital" });
    expect(Object.keys(e).sort()).toEqual(["businessName", "cacStatus", "monthlyRevenue"]);
  });

  it("requires consent", () => {
    expect(errs({ ...validSkills, consent: false }).consent).toBeTruthy();
  });
});

describe("eligibility (auto-reject rules)", () => {
  it("rejects age 36+", () =>
    expect(eligibility({ ageBand: "36+", available: "Yes" })).toEqual({ eligible: false, reason: "age" }));
  it("rejects no availability", () =>
    expect(eligibility({ ageBand: "25-30", available: "No" })).toEqual({
      eligible: false,
      reason: "availability",
    }));
  it("accepts 31-35 who are available", () =>
    expect(eligibility({ ageBand: "31-35", available: "Yes" }).eligible).toBe(true));
});

const parse = (o: object) => talentApplicationSchema.parse(o) as TalentApplication;

describe("screen (PDF scoring rubric)", () => {
  it("awards video 30 + age/availability 15 for an 18-24 applicant", () => {
    const s = screen(parse(validSkills));
    expect(s.breakdown).toEqual({ video: 30, partnerReferral: 0, ageAndAvailability: 15 });
    expect(s.autoPoints).toBe(45);
    expect(s.bandRange).toEqual({
      ifReviewScoresZero: "Reject",
      ifReviewScoresFull: "Shortlist for interview",
    });
  });

  it("adds 15 for a partner referral and flags it for verification", () => {
    // Not open to browsers in the 2027 intake, but staff-keyed entries are still scored by the rubric.
    const s = screen({ ...parse(validSkills), referral: "Platinum Partner", referralPartner: "Acme" });
    expect(s.autoPoints).toBe(60);
    expect(s.flags).toContain("partner_referral_unverified");
    expect(s.bandRange.ifReviewScoresZero).toBe("Waitlist");
  });

  it("gives no age points to 31-35", () => {
    expect(screen(parse({ ...validSkills, ageBand: "31-35" })).breakdown.ageAndAvailability).toBe(0);
  });

  it("flags generic problem statements", () => {
    expect(screen(parse({ ...validSkills, problem: "I want to make money" })).flags).toContain(
      "generic_problem_statement",
    );
    expect(screen(parse(validSkills)).flags).not.toContain("generic_problem_statement");
  });

  it("suggests re-placement per the PDF (Beginner → Skills, Advanced → Jobs)", () => {
    const jobsBeginner = parse({
      ...validSkills,
      track: "Jobs",
      cv: { name: "cv.pdf", type: "application/pdf", size: 20, data: PDF_B64 },
      portfolioUrl: "https://x.y",
    });
    expect(screen(jobsBeginner).suggestedTrack).toBe("Skills");
    expect(screen(jobsBeginner).flags).toContain("skill_level_track_mismatch");
    const skillsAdvanced = parse({ ...validSkills, skillLevel: "Advanced - I have clients / portfolio" });
    expect(screen(skillsAdvanced).suggestedTrack).toBe("Jobs");
    const capitalBeginner = parse({
      ...validSkills,
      track: "Capital",
      businessName: "Farm Co",
      cacStatus: "No, idea stage",
      monthlyRevenue: "No revenue yet",
    });
    expect(screen(capitalBeginner).suggestedTrack).toBe("Capital");
  });

  it("band cut-offs match the PDF", () => {
    expect([band(49), band(50), band(69), band(70), band(100)]).toEqual([
      "Reject",
      "Waitlist",
      "Waitlist",
      "Shortlist for interview",
      "Shortlist for interview",
    ]);
  });
});

describe("NYSC referral", () => {
  const nysc = { ...validSkills, referral: "NYSC", university: "" };

  it.each([
    ["LA/24A/1234", "LA/24A/1234"],
    [" la/24a/1234 ", "LA/24A/1234"],
    ["FC / 23B / 0123", "FC/23B/0123"],
    ["OY/25A2/56789", "OY/25A2/56789"],
  ])("state code %j → %j", (input, out) => expect(normalizeNyscStateCode(input)).toBe(out));

  it.each(["LA24A1234", "LAG/24A/1234", "LA/2024/1234", "LA/24A/", "1234", "LA/24A/1234567"])(
    "rejects state code %j",
    (input) => expect(normalizeNyscStateCode(input)).toBeNull(),
  );

  it.each([
    ["NYSC/UNILAG/2024/123456", "NYSC/UNILAG/2024/123456"],
    ["nysc/futa/2023/98765", "NYSC/FUTA/2023/98765"],
    ["NYSC/ABU-ZARIA/2025/1", "NYSC/ABU-ZARIA/2025/1"],
  ])("call-up number %j → %j", (input, out) => expect(normalizeNyscCallUp(input)).toBe(out));

  it.each(["UNILAG/2024/123456", "NYSC/UNILAG/24/123456", "NYSC//2024/1", "LA/24A/1234"])(
    "rejects call-up number %j",
    (input) => expect(normalizeNyscCallUp(input)).toBeNull(),
  );

  it("requires both codes when NYSC referred the applicant", () => {
    const e = errs(nysc);
    expect(e.nyscCallUpNumber).toMatch(/call-up number/);
    expect(e.nyscStateCode).toMatch(/state code/);
  });

  it("explains the expected format when a code is malformed", () => {
    const e = errs({ ...nysc, nyscCallUpNumber: "12345", nyscStateCode: "Lagos" });
    expect(e.nyscCallUpNumber).toMatch(/NYSC\/UNILAG\/2024\/123456/);
    expect(e.nyscStateCode).toMatch(/LA\/24A\/1234/);
  });

  it("accepts valid codes, but the 2027 intake refuses NYSC itself", () => {
    expect(
      errs({ ...nysc, nyscCallUpNumber: "NYSC/UNILAG/2024/123456", nyscStateCode: "LA/24A/1234" }),
    ).toEqual({ referral: INTAKE_REFERRAL_ERROR });
  });

  it("does not ask other referrals for NYSC codes", () => {
    expect(errs(validSkills).nyscStateCode).toBeUndefined();
  });

  it("normalises codes for NYSC, never sends NYSC in the 2027 intake, and blanks them for anyone else", () => {
    const stripped = stripOtherTracks({
      ...parse(validSkills),
      referral: "NYSC",
      university: "",
      nyscCallUpNumber: "nysc/unilag/2024/123456",
      nyscStateCode: "la/24a/1234",
    });
    expect(stripped.nyscCallUpNumber).toBe("NYSC/UNILAG/2024/123456");
    expect(stripped.nyscStateCode).toBe("LA/24A/1234");
    expect(
      prepare.talent({ ...nysc, nyscCallUpNumber: "NYSC/UNILAG/2024/1", nyscStateCode: "LA/24A/1" }).ok,
    ).toBe(false);

    const other = prepare.talent({
      ...validSkills,
      nyscCallUpNumber: "NYSC/UNILAG/2024/1",
      nyscStateCode: "LA/24A/1",
    });
    expect(other.ok && other.fields.nyscCallUpNumber).toBe("");
    expect(other.ok && other.fields.nyscStateCode).toBe("");
  });
});

describe("stripOtherTracks", () => {
  it("removes answers from tracks the applicant did not choose", () => {
    const d = parse({ ...validSkills, businessName: "leftover", portfolioUrl: "https://x.y" });
    const s = stripOtherTracks(d);
    expect(s.businessName).toBe("");
    expect(s.portfolioUrl).toBe("");
    expect(s.skill).toBe("Data Analytics");
  });
});

describe("applicationWindow (2027 intake: 1 to 31 Jan 2027, Lagos, no extension)", () => {
  it.each([
    ["2026-12-31T22:59:59Z", "upcoming"], // 23:59:59 WAT 31 Dec 2026
    ["2026-12-31T23:00:00Z", "open"], // 00:00 WAT 1 Jan 2027
    ["2027-01-31T22:59:59Z", "open"], // 23:59:59 WAT 31 Jan
    ["2027-01-31T23:00:00Z", "closed"], // 00:00 WAT 1 Feb
    ["2026-12-18T12:00:00Z", "upcoming"], // the day the reopening was announced
  ])("%s → %s", (iso, status) => expect(applicationWindow(Date.parse(iso))).toBe(status));

  it("the published dates are the window's first and last day, and say who can apply", () => {
    expect(talentApplication.deadlineIso).toBe(WINDOW.closesIso);
    expect(talentApplication.deadline).toBe("31 January 2027");
    expect(talentApplication.portalOpens).toBe("1 January 2027");
    expect(talentApplication.intake.body).toContain("1st January 2027");
    expect(talentApplication.intake.body).toContain("31st January 2027");
    expect(talentApplication.intake.who).toMatch(/FUNAAB, NITDA or BOI/);
    expect(talentApplication.intake.who).toMatch(/NYSC referrals are not part of this intake/);
    expect(talentApplication.intake.carriedForward).toContain("do NOT need to apply again");
  });

  const BACKEND_CONFIG = join(
    __dirname,
    "..",
    "..",
    "central-backend",
    "services",
    "api",
    "config",
    "central.php",
  );
  it.skipIf(!existsSync(BACKEND_CONFIG))("matches the window the central backend enforces", () => {
    const php = readFileSync(BACKEND_CONFIG, "utf8");
    const next = new Date(Date.parse(`${WINDOW.closesIso}T00:00:00Z`) + 86_400_000)
      .toISOString()
      .slice(0, 10);
    expect(php).toContain(`'opens' => '${WINDOW.opensIso} 00:00:00'`);
    expect(php).toContain(`'closes' => '${next} 00:00:00'`);
    expect(php).toContain(`'deadline' => '${WINDOW.closesIso} 23:59:59'`);
  });

  it("honours the override", () => {
    expect(applicationWindow(Date.parse("2026-01-01T00:00:00Z"), "open")).toBe("open");
    expect(applicationWindow(Date.parse("2027-01-10T00:00:00Z"), "closed")).toBe("closed");
  });
});

describe("2027 intake referrals (convener, 18 Dec 2026: no NYSC; FUNAAB, NITDA, BOI, open)", () => {
  const base = { ...validSkills };
  it("accepts FUNAAB, NITDA, BOI and open applicants", () => {
    for (const r of [
      { referral: "University", university: "funaab" },
      { referral: "NITDA" },
      { referral: "BOI" },
      { referral: "Open Application" },
    ]) {
      expect(talentApplicationSchema.safeParse({ ...base, ...r }).success, JSON.stringify(r)).toBe(true);
    }
  });

  it("refuses NYSC, Platinum Partner and any other university", () => {
    expect(conditionalErrors({ ...base, referral: "NYSC" }).referral).toBe(INTAKE_REFERRAL_ERROR);
    expect(
      conditionalErrors({ ...base, referral: "Platinum Partner", referralPartner: "Acme" }).referral,
    ).toBe(INTAKE_REFERRAL_ERROR);
    expect(conditionalErrors({ ...base, referral: "University", university: "unilag" }).university).toBe(
      INTAKE_UNIVERSITY_ERROR,
    );
    expect(
      conditionalErrors({ ...base, referral: "University", university: "other", universityOther: "X" })
        .university,
    ).toBe(INTAKE_UNIVERSITY_ERROR);
  });

  it("offers exactly the intake's referrals, naming FUNAAB", () => {
    expect(INTAKE_REFERRAL_OPTIONS.map((o) => o.value)).toEqual([...INTAKE.referrals]);
    expect(INTAKE_REFERRAL_OPTIONS[0].label).toContain("FUNAAB");
    expect(INTAKE_REFERRAL_OPTIONS.some((o) => /NYSC/.test(o.label))).toBe(false);
  });

  it("only a FUNAAB link prefills the university", () => {
    expect(universityFromQuery("funaab")).toBe("funaab");
    expect(universityFromQuery("unilag")).toBeNull();
  });

  const BACKEND = join(__dirname, "..", "..", "central-backend", "services", "api", "config", "central.php");
  it.skipIf(!existsSync(BACKEND))("matches the referrals the backend accepts from browsers", () => {
    const php = readFileSync(BACKEND, "utf8");
    expect(php).toContain(`'referrals' => [${INTAKE.referrals.map((r) => `'${r}'`).join(", ")}]`);
    expect(php).toContain(`'universities' => [${INTAKE.universities.map((u) => `'${u}'`).join(", ")}]`);
    expect(php).toContain(`'intake' => '${INTAKE.year}'`);
  });

  it("refuses an application without the Terms & Conditions", () => {
    const { acceptTerms: _a, ...rest } = base as Record<string, unknown>;
    void _a;
    expect(talentApplicationSchema.safeParse(rest).success).toBe(false);
    expect(talentApplicationSchema.safeParse({ ...base, acceptTerms: false }).success).toBe(false);
  });
});

describe("prepare.talent (what the browser sends to the backend)", () => {
  it("refuses ineligible applicants with the PDF's message", () => {
    expect(prepare.talent({ ...validSkills, ageBand: "36+" })).toEqual({
      ok: false,
      error: "Thank you, you are not eligible.",
    });
  });

  it("refuses invalid input", () => {
    expect(prepare.talent({ ...validSkills, email: "nope" }).ok).toBe(false);
  });

  it("sends a normalised, screened application with other tracks cleared", () => {
    const p = prepare.talent({ ...validSkills, businessName: "leftover" });
    if (!p.ok) throw new Error(p.error);
    expect(p.fields.whatsapp).toBe("+2348031234567");
    expect(p.fields.businessName).toBe("");
    expect((p.fields.screening as { autoPoints: number }).autoPoints).toBe(45);
    expect(p.fields.website).toBe(""); // honeypot travels; the backend checks it
  });
});

describe("windowCountdown (Talent Fund 2027 countdown)", () => {
  const at = (iso: string) => Date.parse(iso);

  it("the window instants are 00:00 WAT on 1 January and 1 February 2027", () => {
    expect(new Date(WINDOW_OPENS_MS).toISOString()).toBe("2026-12-31T23:00:00.000Z");
    expect(new Date(WINDOW_CLOSES_MS).toISOString()).toBe("2027-01-31T23:00:00.000Z");
  });

  it("counts to the opening while upcoming", () => {
    const c = windowCountdown(at("2026-12-22T10:00:00+01:00"));
    expect(c.status).toBe("upcoming");
    expect(c.targetMs).toBe(WINDOW_OPENS_MS);
    expect(c.countdown).toMatchObject({ status: "upcoming", days: 9, hours: 14, minutes: 0, seconds: 0 });
  });

  it("switches to the deadline at the opening instant", () => {
    expect(windowCountdown(WINDOW_OPENS_MS - 1000).countdown).toMatchObject({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
    });
    const c = windowCountdown(WINDOW_OPENS_MS);
    expect(c.status).toBe("open");
    expect(c.targetMs).toBe(WINDOW_CLOSES_MS);
    expect(c.countdown).toMatchObject({ days: 31, hours: 0, minutes: 0, seconds: 0 });
  });

  it("one second before the deadline, then nothing", () => {
    expect(windowCountdown(WINDOW_CLOSES_MS - 1000).countdown).toMatchObject({
      status: "upcoming",
      days: 0,
      seconds: 1,
    });
    expect(windowCountdown(WINDOW_CLOSES_MS)).toEqual({ status: "closed", targetMs: null, countdown: null });
  });

  it("honours the override and never invents a date", () => {
    expect(windowCountdown(at("2026-12-22T10:00:00+01:00"), "open").targetMs).toBe(WINDOW_CLOSES_MS);
    expect(windowCountdown(at("2027-01-15T12:00:00+01:00"), "closed").status).toBe("closed");
    // Forced open after the deadline: counts to the published deadline, reading zero.
    const late = windowCountdown(at("2027-03-01T12:00:00+01:00"), "open");
    expect(late.targetMs).toBe(WINDOW_CLOSES_MS);
    expect(late.countdown).toMatchObject({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});
