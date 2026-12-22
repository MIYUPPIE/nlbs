import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  cannotApply,
  eligibility,
  keyDates,
  pitchDates,
  pitchFees,
  regulatedSectors,
} from "@/data/pitch-arena";
import {
  CAC_NOT_PDF,
  CAC_REQUIRED,
  CAC_TOO_BIG,
  INELIGIBLE,
  pitchApplicationSchema,
  pitchPayload,
  type PitchApplication,
} from "@/lib/pitch-form";
import { validCacCertificate, validPitch } from "./fixtures";

/**
 * Official eligibility criteria for the Startup Pitch Arena (convener, 21 Dec 2026)
 * and the confirmed timeline (Top 50 on 5 March, Exhibition Fee by 10 March 2027).
 */
const errorsFor = (input: Record<string, string>) => {
  const r = pitchApplicationSchema.safeParse(input);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
};
const PHP_FORM = join(
  __dirname,
  "../../central-backend/services/api/app/Forms/Nlbs/PitchApplicationForm.php",
);

describe("who can apply", () => {
  it("accepts the reference application", () => {
    expect(errorsFor(validPitch)).toEqual({});
  });

  it.each([
    ["cacStatus", "Not registered yet, or registration in progress", INELIGIBLE.cacStatus],
    ["startupAge", "Under 6 months", INELIGIBLE.startupAgeYoung],
    ["startupAge", "More than 5 years", INELIGIBLE.startupAge],
    ["fundingStage", "Series A or later", INELIGIBLE.fundingStage],
    ["fundingBand", "Below ₦10 million", INELIGIBLE.fundingBand],
    ["fundingBand", "Above ₦100 million", INELIGIBLE.fundingBand],
  ])("%s = %s is not eligible", (field, value, message) => {
    expect(errorsFor({ ...validPitch, [field]: value })).toEqual({ [field]: message });
  });

  it("points unregistered founders to the Talent Fund", () => {
    expect(INELIGIBLE.cacStatus).toMatch(/apply for the Nigeria 2.0 Talent Fund first/);
  });

  it("the youngest eligible startup is 6 to 12 months old", () => {
    expect(errorsFor({ ...validPitch, startupAge: "6 to 12 months" })).toEqual({});
  });

  it("NGOs, churches and political campaigns cannot apply", () => {
    expect(errorsFor({ ...validPitch, notForProfit: "" })).toHaveProperty("notForProfit");
  });

  it("regulated sectors must answer the licence question, and 'No, not yet' is not eligible", () => {
    expect([...regulatedSectors]).toEqual(["Fintech", "HealthTech", "EdTech / TalentTech"]);
    for (const sector of regulatedSectors) {
      expect(errorsFor({ ...validPitch, sector, licence: "" }), sector).toHaveProperty("licence");
      expect(errorsFor({ ...validPitch, sector, licence: "No, not yet" }), sector).toEqual({
        licence: INELIGIBLE.licence,
      });
      expect(
        errorsFor({
          ...validPitch,
          sector,
          licence: "Yes, we hold the licence or approval our sector needs",
        }),
      ).toEqual({});
    }
  });

  it("other sectors are not asked, and send the licence empty", () => {
    const d = pitchApplicationSchema.parse({ ...validPitch, licence: "No, not yet" }) as PitchApplication;
    expect(pitchPayload(d).licence).toBe("");
  });

  it("the deck must be confirmed as 10 slides or fewer", () => {
    expect(errorsFor({ ...validPitch, deckSlides: "" })).toHaveProperty("deckSlides");
  });
});

describe("CAC certificate", () => {
  it("is required", () => {
    expect(errorsFor({ ...validPitch, cacCertificate: "" })).toEqual({ cacCertificate: CAC_REQUIRED });
  });
  it("must be a PDF", () => {
    const notPdf = { ...validCacCertificate, data: Buffer.from("GIF89a").toString("base64") };
    expect(errorsFor({ ...validPitch, cacCertificate: JSON.stringify(notPdf) })).toEqual({
      cacCertificate: CAC_NOT_PDF,
    });
  });
  it("must be 2 MB or smaller", () => {
    const big = { ...validCacCertificate, size: 2 * 1024 * 1024 + 1 };
    expect(errorsFor({ ...validPitch, cacCertificate: JSON.stringify(big) })).toEqual({
      cacCertificate: CAC_TOO_BIG,
    });
  });
  it("travels as {name, type, size, data}, with the eligibility answers typed", () => {
    const p = pitchPayload(pitchApplicationSchema.parse(validPitch) as PitchApplication);
    expect(p.cacCertificate).toEqual(validCacCertificate);
    expect(p).toMatchObject({ notForProfit: true, deckSlides: true, fundingStage: "Seed" });
  });
});

describe("published criteria and timeline", () => {
  it("lists the convener's not-eligible groups", () => {
    const text = cannotApply.join(" | ");
    for (const s of [
      "Unregistered businesses",
      "no prototype",
      "NGOs, churches and political campaigns",
      "licence",
    ])
      expect(text).toContain(s);
    expect(eligibility.join(" ")).toMatch(/₦10 million to ₦100 million/);
    expect(eligibility.join(" ")).toMatch(/at least 6 months old/);
  });

  it("Top 50 on 5 March, Exhibition Fee of ₦250,000 by 10 March 2027, no extension", () => {
    expect(pitchDates.top50Iso).toBe("2027-03-05");
    expect(pitchDates.exhibitionFeeIso).toBe("2027-03-10");
    expect(pitchFees.exhibition).toBe(250_000);
    expect(pitchFees.deadlineRule).toMatch(/no extension and no late payment/);
    expect(pitchFees.deadlineRule).toMatch(/waitlisted startup/);
    const fee = keyDates.find((d) => d.iso === pitchDates.exhibitionFeeIso);
    expect(fee?.milestone).toMatch(/Exhibition Fee deadline/);
    expect(keyDates.find((d) => d.iso === pitchDates.deadlineIso)?.date).toBe(
      "28 February 2027, 11:59 PM WAT",
    );
  });

  it.skipIf(!existsSync(PHP_FORM))("the backend refuses the same answers", () => {
    const php = readFileSync(PHP_FORM, "utf8");
    expect(php).toContain("Rule::in([self::CAC[0]])");
    expect(php).toContain("Rule::in(array_slice(self::AGES, 1, -1))");
    expect(php).toContain("Rule::in([self::FUNDING_BANDS[1]])");
    expect(php).toContain("'required_if:sector,'.implode(',', self::REGULATED)");
    expect(php).toContain(
      "'cacCertificate' => ['mime' => 'application/pdf', 'max_bytes' => self::CAC_MAX_BYTES",
    );
    for (const s of regulatedSectors) expect(php).toContain(`'${s}'`);
  });
});
