/**
 * NLBS 2027 Startup Pitch Arena (convener brief, 9 Dec 2026): page content,
 * dates, fee, judging weights and the application form's rules, kept in step
 * with the central backend (app/Forms/Nlbs/PitchApplicationForm.php).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { event } from "@/data/event";
import {
  eligibility,
  focusSectors,
  judgingCriteria,
  keyDates,
  pitchContacts,
  pitchDates,
  pitchFees,
  waLink,
} from "@/data/pitch-arena";
import { prepare } from "@/lib/outgoing";
import {
  INELIGIBLE,
  isPitchOpen,
  pitchApplicationSchema,
  pitchClosesAtMs,
  pitchPayload,
} from "@/lib/pitch-form";
import { validPitch } from "./fixtures";

const ROOT = join(__dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const lagos = (iso: string) => Date.parse(`${iso}+01:00`);
const PHP_FORM = join(ROOT, "../central-backend/services/api/app/Forms/Nlbs/PitchApplicationForm.php");
const PHP_CONFIG = join(ROOT, "../central-backend/services/api/config/central.php");

describe("the brief's facts", () => {
  it("dates: deadline 28 Feb, Top 50 on 5 Mar, Top 10 on 10 Mar, live on summit day", () => {
    expect(pitchDates.deadlineIso).toBe("2027-02-28");
    expect(pitchDates.top50Iso).toBe("2027-03-05");
    expect(pitchDates.top10Iso).toBe("2027-03-10");
    expect(pitchDates.liveIso).toBe(event.date.iso);
    expect(pitchDates.live).toBe(event.date.display);
    const isos = keyDates.filter((d) => d.iso).map((d) => d.iso!);
    expect([...isos].sort()).toEqual(isos);
  });

  it("judging is out of 100 across five criteria", () => {
    expect(judgingCriteria.map((c) => c.weight)).toEqual([20, 20, 25, 20, 15]);
    expect(judgingCriteria.reduce((n, c) => n + c.weight, 0)).toBe(100);
  });

  it("fees: free to apply, ₦250,000 Exhibition Fee for the Top 50", () => {
    expect(pitchFees.application).toBe("Free");
    expect(pitchFees.exhibitionDisplay).toBe(`₦${pitchFees.exhibition.toLocaleString("en-NG")}`);
    expect(pitchFees.exhibition).toBe(250_000);
  });

  it("six eligibility rules (official criteria, 21 Dec 2026) and eleven focus sectors", () => {
    expect(eligibility).toHaveLength(6);
    expect(focusSectors).toHaveLength(11);
  });

  it("contacts: secretariat, WhatsApp-only line and the convener", () => {
    expect(pitchContacts.secretariat.name).toBe("Toyin Ogunbi");
    expect(waLink(pitchContacts.secretariat.whatsapp)).toBe("https://wa.me/2349091599876");
    expect(pitchContacts.convener.phone).toBe("+234 803 231 5349");
  });

  it("copy has no em or en dashes", () => {
    for (const f of [
      "src/data/pitch-arena.ts",
      "src/app/startup-pitch/page.tsx",
      "src/components/forms/PitchApplicationForm.tsx",
    ])
      expect(read(f), f).not.toMatch(/[–—]/);
  });
});

describe("application window", () => {
  it("is open now and to the last second of 28 Feb 2027 in Lagos, closed from 00:00 on 1 Mar", () => {
    expect(isPitchOpen(lagos("2026-12-09T12:00:00"))).toBe(true);
    expect(isPitchOpen(lagos("2027-02-28T23:59:59"))).toBe(true);
    expect(isPitchOpen(lagos("2027-03-01T00:00:00"))).toBe(false);
    expect(pitchClosesAtMs).toBe(Date.parse("2027-02-28T23:00:00Z"));
    expect(isPitchOpen(lagos("2027-03-02T00:00:00"), "open")).toBe(true);
    expect(isPitchOpen(lagos("2027-01-02T00:00:00"), "closed")).toBe(false);
  });

  it.skipIf(!existsSync(PHP_CONFIG))("matches the backend's deadline", () => {
    expect(readFileSync(PHP_CONFIG, "utf8")).toMatch(
      /'nlbs_pitch' => \[\s*'closes' => '2027-03-01 00:00:00'/,
    );
  });
});

describe("application form", () => {
  it("accepts a complete application and sends typed fields", () => {
    const p = prepare.pitch(validPitch);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.fields).toMatchObject({
      teamSize: 9,
      attendInPerson: true,
      exhibitionFee: true,
      accurate: true,
      website: "",
    });
    expect(p.fields.startupWebsite).toBe("https://farmlink.example");
  });

  it.each([
    ["startupAge", "More than 5 years", INELIGIBLE.startupAge],
    ["productStage", "Idea only, not built yet", INELIGIBLE.productStage],
    ["validation", "None yet", INELIGIBLE.validation],
  ])("refuses %s = %s with the brief's reason", (field, value, message) => {
    const r = pitchApplicationSchema.safeParse({ ...validPitch, [field]: value });
    expect(r.success).toBe(false);
    expect(r.error?.issues.find((i) => i.path[0] === field)?.message).toBe(message);
  });

  it("requires every commitment, a real video link and a known sector", () => {
    for (const k of ["attendInPerson", "exhibitionFee", "accurate"])
      expect(pitchApplicationSchema.safeParse({ ...validPitch, [k]: "" }).success, k).toBe(false);
    expect(pitchApplicationSchema.safeParse({ ...validPitch, videoUrl: "my video" }).success).toBe(false);
    expect(pitchApplicationSchema.safeParse({ ...validPitch, sector: "Oil and gas" }).success).toBe(false);
    expect(pitchApplicationSchema.safeParse({ ...validPitch, teamSize: "0" }).success).toBe(false);
  });

  it("a filled honeypot still travels as `website` (the backend drops it)", () => {
    const d = pitchApplicationSchema.parse(validPitch);
    expect(pitchPayload({ ...d, website: "" }).website).toBe("");
  });

  it.skipIf(!existsSync(PHP_FORM))("option lists are the backend's", () => {
    const php = readFileSync(PHP_FORM, "utf8");
    for (const s of focusSectors) expect(php, s).toContain(`'${s}'`);
    const form = read("src/lib/pitch-form.ts");
    const options = [...form.matchAll(/= \[([\s\S]*?)\] as const/g)].flatMap(([, list]) =>
      [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]),
    );
    expect(options.length).toBe(5 + 2 + 3 + 3 + 3 + 3 + 5); // ages, CAC, funding stages, bands, licence, product stages, validation
    for (const opt of options) expect(php, opt).toContain(`'${opt}'`);
  });
});

describe("the page", () => {
  it("has the form, the dates anchor and the contacts", () => {
    const page = read("src/app/startup-pitch/page.tsx");
    expect(page).toContain("<PitchApplicationForm");
    expect(page).toContain('id="apply"');
    expect(page).toContain('id="dates"');
    expect(page).toContain("waLink(pc.secretariat.whatsapp)");
  });

  it("the homepage teaser links to the application", () => {
    expect(read("src/components/sections/StartupPitchSection.tsx")).toContain('href="/startup-pitch#apply"');
  });
});
