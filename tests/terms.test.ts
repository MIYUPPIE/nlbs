/**
 * Convener, 18 Dec 2026: the NLBS 2027 Terms & Conditions must be clickable
 * and accepted before final submission of any registration: Talent Fund,
 * Startup Pitch Arena, delegate registration, partner / sponsorship (NDPA,
 * FCCPA, SON).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGAL, PRIVACY_PATHS } from "@/lib/privacy";
import { TERMS_PATH, TERMS_REQUIRED, TERMS_TITLE, TERMS_VERSION } from "@/lib/terms";
import { registrationSchema } from "@/lib/registration";
import { pitchApplicationSchema } from "@/lib/pitch-form";
import { sponsorFormSchema } from "@/lib/sponsor-form";
import { talentApplicationSchema } from "@/lib/talent-form";
import { prepare } from "@/lib/outgoing";
import { classPayment } from "@/data/registration-plan";
import { validPitch, validRegistration } from "./fixtures";
import { validSkills } from "./talent-form.test";

const ROOT = join(__dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ");

const sponsor = {
  companyName: "Example Telecoms Ltd",
  industry: "Technology & Telecommunications",
  companyWebsite: "https://example.com",
  billingAddress: "Example Telecoms Ltd, 1 Marina, Lagos",
  contactName: "Ada Obi",
  jobTitle: "Brand Director",
  email: "ada@example.com",
  phone: "+234 801 234 5678",
  whatsapp: "",
  track: "Official Sponsor",
  tier: "Gold",
  exclusivity: "",
  objectives: "",
  callAvailability: "",
  passHolders: "",
  acknowledge: "yes",
  acceptTerms: "yes",
  website: "",
};

describe("terms acceptance", () => {
  it("every registration form refuses to send without it, and sends it as true", () => {
    const cases = [
      ["registration", registrationSchema, validRegistration, ""],
      ["sponsor", sponsorFormSchema, sponsor, ""],
      ["pitch", pitchApplicationSchema, validPitch, ""],
      ["talent", talentApplicationSchema, validSkills, false],
    ] as const;
    for (const [form, schema, valid, off] of cases) {
      const r = schema.safeParse({ ...valid, acceptTerms: off });
      expect(r.success, form).toBe(false);
      if (!r.success) {
        expect(r.error.issues.find((i) => i.path[0] === "acceptTerms")?.message, form).toBe(TERMS_REQUIRED);
      }
      expect(prepare[form]({ ...valid, acceptTerms: off }).ok, form).toBe(false);
      const sent = prepare[form](valid);
      expect(sent.ok, form).toBe(true);
      if (sent.ok) expect(sent.fields.acceptTerms, form).toBe(true);
    }
  });

  it("uses the same message as the backend", () => {
    const php = (() => {
      try {
        return read("../central-backend/services/api/app/Forms/FormDefinition.php");
      } catch {
        return null;
      }
    })();
    if (php) expect(php).toContain(`TERMS_MESSAGE = '${TERMS_REQUIRED}'`);
  });

  it("the version sent is the dated version of the legal pages", () => {
    expect(TERMS_VERSION).toBe(LEGAL.version);
    expect(TERMS_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(TERMS_PATH).toBe(PRIVACY_PATHS.terms);
  });

  it("every registration form shows the clickable terms box before its submit button", () => {
    for (const f of [
      "src/components/forms/RegistrationForm.tsx",
      "src/components/forms/SponsorForm.tsx",
      "src/components/forms/PitchApplicationForm.tsx",
      "src/components/talent/TalentApplicationForm.tsx",
    ]) {
      const src = read(f);
      expect(src, f).toContain("<TermsConsent");
      expect(src.indexOf("<TermsConsent"), f).toBeLessThan(src.lastIndexOf('type="submit"'));
    }
    const box = read("src/components/legal/TermsConsent.tsx");
    expect(box).toContain("href={TERMS_PATH}");
    expect(box).toContain('target="_blank"');
  });
});

describe("the terms page", () => {
  const doc = LEGAL.docs.terms;
  it("is the convener's NLBS 2027 Terms & Conditions, all 16 sections", () => {
    expect(TERMS_TITLE).toBe("Terms & Conditions");
    expect(doc.toc.filter((t) => /^\d+\. /.test(t.heading))).toHaveLength(16);
    const t = text(doc.html);
    for (const s of [
      "Eko Convention Centre, Eko Hotels & Suites, Victoria Island, Lagos, Nigeria",
      "Nigeria 2.0: Unlocking Capital, Talent and Technology for a Resilient Economy",
      "will be issued for no-shows, late cancellations within 7 days of the Summit",
      "Nigeria Data Protection Act 2023",
    ])
      expect(t).toContain(s);
  });

  it("the refund line beside the price says what section 3 says", () => {
    const t = text(doc.html);
    expect(t).toContain("Name transfers / substitutions may be requested up to 7 days before the Summit");
    expect(classPayment.refunds).toMatch(/No refund for no-shows or cancellations within 7 days/);
    expect(classPayment.refunds).toMatch(/up to 7 days before/);
    expect(read("src/components/forms/RegistrationForm.tsx")).toContain('href="/terms#cancellation"');
    expect(doc.toc.map((x) => x.id)).toContain("cancellation");
  });
});
