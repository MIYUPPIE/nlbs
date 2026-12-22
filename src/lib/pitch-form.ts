import { z } from "zod";
import {
  deckAreas,
  focusSectors,
  pitchDates,
  pitchFees,
  regulatedSectors,
  talentFundFirst,
} from "@/data/pitch-arena";
import { TERMS_REQUIRED } from "@/lib/terms";

/**
 * NLBS 2027 Pitch Arena application (form key `pitch`). Applications are open
 * now and close at the end of 28 February 2027, Lagos time (00:00 on 1 March).
 * The central backend (app/Forms/Nlbs/PitchApplicationForm.php) validates the
 * same fields and refuses applications after the same instant
 * (config central.nlbs_pitch.closes); tests/pitch-arena.test.ts compares them.
 *
 * The 2-minute pitch video is a link (YouTube unlisted, Google Drive, Loom,
 * Instagram or TikTok): phone video files exceed what the site can accept.
 *
 * The pitch deck (convener, 18 Dec 2026) is a PDF up to 5 MB, sent as base64
 * ({name, type, size, data}) like the Talent Fund CV, and the founder ticks
 * each of the five areas it covers (`deckAreas`). The form keeps the deck as
 * a JSON string in its values (every value is a string); pitchPayload turns
 * it back into the object the backend stores.
 *
 * Official eligibility criteria (convener, 21 Dec 2026): CAC registered and at
 * least 6 months old, pre-seed or seed, seeking ₦10 million to ₦100 million, a
 * licence in regulated sectors, not an NGO, church or political campaign, a CAC
 * certificate (PDF up to 2 MB, `cacCertificate`) and a deck of 10 slides or fewer.
 */

export const DECK_MAX_BYTES = 5 * 1024 * 1024;

/** Base64 of "%PDF-" starts with "JVBERi0". */
const looksLikePdf = (b64: string) => b64.startsWith("JVBERi0");
const base64Bytes = (b64: string) => Math.floor((b64.replace(/=+$/, "").length * 3) / 4);

export const DECK_REQUIRED = "Upload your pitch deck as a PDF (5 MB or smaller).";
export const DECK_NOT_PDF =
  "Your pitch deck must be a PDF. Export it from PowerPoint, Keynote or Google Slides as PDF.";
export const DECK_TOO_BIG =
  "Your pitch deck must be 5 MB or smaller. Compress the PDF or reduce image quality.";

export const deckSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.literal("application/pdf", { error: DECK_NOT_PDF }),
  size: z.number().int().positive().max(DECK_MAX_BYTES, DECK_TOO_BIG),
  data: z
    .string()
    .refine(looksLikePdf, DECK_NOT_PDF)
    .refine((d) => base64Bytes(d) <= DECK_MAX_BYTES, DECK_TOO_BIG),
});

export type DeckUpload = z.infer<typeof deckSchema>;

/** The deck as the form stores it (a JSON string), or null if empty or malformed. */
export function parseDeck(raw: string | undefined): DeckUpload | null {
  if (!raw) return null;
  try {
    const r = deckSchema.safeParse(JSON.parse(raw));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

/** Why a chosen file cannot be the deck, before it is read; null if fine. */
export function deckFileProblem(file: { type: string; size: number; name: string }): string | null {
  const pdf = file.type === "application/pdf" || (file.type === "" && /\.pdf$/i.test(file.name));
  if (!pdf) return DECK_NOT_PDF;
  if (file.size > DECK_MAX_BYTES) return DECK_TOO_BIG;
  return null;
}

export const CAC_MAX_BYTES = 2 * 1024 * 1024;
export const CAC_REQUIRED = "Upload your CAC certificate as a PDF (2 MB or smaller).";
export const CAC_NOT_PDF =
  "Your CAC certificate must be a PDF. Download it from the CAC portal, or scan it to PDF.";
export const CAC_TOO_BIG = "Your CAC certificate must be 2 MB or smaller.";

/** A PDF upload as the form stores it ({name, type, size, data}), with its own limit and messages. */
export function pdfSchema(maxBytes: number, notPdf: string, tooBig: string) {
  return z.object({
    name: z.string().min(1).max(200),
    type: z.literal("application/pdf", { error: notPdf }),
    size: z.number().int().positive().max(maxBytes, tooBig),
    data: z
      .string()
      .refine(looksLikePdf, notPdf)
      .refine((d) => base64Bytes(d) <= maxBytes, tooBig),
  });
}

export const cacCertificateSchema = pdfSchema(CAC_MAX_BYTES, CAC_NOT_PDF, CAC_TOO_BIG);

/** Parses a stored PDF upload (a JSON string) against a schema; null if empty or malformed. */
export function parsePdf(raw: string | undefined, schema: z.ZodType<DeckUpload>): DeckUpload | null {
  if (!raw) return null;
  try {
    const r = schema.safeParse(JSON.parse(raw));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

/** Why a chosen file cannot be uploaded, before it is read; null if fine. */
export function pdfFileProblem(
  file: { type: string; size: number; name: string },
  maxBytes: number,
  notPdf: string,
  tooBig: string,
): string | null {
  const pdf = file.type === "application/pdf" || (file.type === "" && /\.pdf$/i.test(file.name));
  if (!pdf) return notPdf;
  if (file.size > maxBytes) return tooBig;
  return null;
}

/** Form field name for each area's tick box, e.g. deckProblem. */
export const deckFieldName = (key: string) => `deck${key[0].toUpperCase()}${key.slice(1)}`;
export const DECK_FIELDS = deckAreas.map((a) => deckFieldName(a.key));

export const pitchWindow = {
  /** 00:00 on 1 March 2027 in Lagos (WAT): open to the end of 28 February. */
  closesAt: "2027-03-01T00:00:00+01:00",
  closed: `Applications closed at the end of ${pitchDates.deadline}.`,
} as const;

export const pitchClosesAtMs = Date.parse(pitchWindow.closesAt);

/** NEXT_PUBLIC_PITCH_APPLICATIONS_OVERRIDE=open|closed forces it (e2e only). */
export function isPitchOpen(now: number, override?: string): boolean {
  if (override === "open") return true;
  if (override === "closed") return false;
  return now < pitchClosesAtMs;
}

/** The first and last fail the criteria (at least 6 months old; no more than 5 years). */
export const startupAges = [
  "Under 6 months",
  "6 to 12 months",
  "1 to 2 years",
  "3 to 5 years",
  "More than 5 years",
] as const;
/** Only a registered startup is eligible (criteria, 21 Dec 2026); the second option explains why. */
export const cacStatuses = [
  "Registered with CAC",
  "Not registered yet, or registration in progress",
] as const;
/** Pre-seed or seed only. */
export const fundingStages = ["Pre-seed", "Seed", "Series A or later"] as const;
/** ₦10 million to ₦100 million only. */
export const fundingBands = [
  "Below ₦10 million",
  "₦10 million to ₦100 million",
  "Above ₦100 million",
] as const;
/** Asked only in regulated sectors (fintech, health, education). The last is not eligible. */
export const licenceStatuses = [
  "Yes, we hold the licence or approval our sector needs",
  "Not required for what we do",
  "No, not yet",
] as const;
export const isRegulatedSector = (sector: string) => (regulatedSectors as readonly string[]).includes(sector);
export const productStages = [
  "Working prototype / MVP with evidence of testing",
  "Live product or service with customers",
  "Idea only, not built yet",
] as const;
export const validationTypes = [
  "Paying customers",
  "Pilot users",
  "Signed LOI / MOU",
  "Other clear evidence of market validation",
  "None yet",
] as const;

/** Answers that fail the brief's "who can apply" rules, with the reason shown to the founder. */
export const INELIGIBLE: Record<string, string> = {
  cacStatus: `The Pitch Arena is for startups registered with CAC. ${talentFundFirst}`,
  startupAgeYoung: "The Pitch Arena is for startups at least 6 months old.",
  startupAge: "The Pitch Arena is for startups no more than 5 years old.",
  fundingStage: "The Pitch Arena is for pre-seed and seed stage startups.",
  fundingBand:
    "The Pitch Arena is for startups seeking ₦10 million to ₦100 million in investment or partnership.",
  licence:
    "Startups in fintech, health or education need the licence or approval their sector requires before they apply.",
  productStage:
    "The Pitch Arena needs a product or service that is already built: at least a working prototype or MVP with evidence of testing.",
  validation:
    "The Pitch Arena needs at least one paying customer, pilot user or signed LOI / MOU, or clear evidence of market validation.",
};

const req = (label: string, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

const long = (label: string, min = 20, max = 1500) =>
  req(label, max).refine(
    (v) => v.length >= min,
    `Please give a little more detail (at least ${min} characters).`,
  );

const phone = (label: string) =>
  req(label, 20).refine((v) => /^\+?[\d\s()-]{7,20}$/.test(v) && v.replace(/\D/g, "").length >= 7, {
    message: `Enter a valid ${label.toLowerCase()}.`,
  });

export const isHttpUrl = (v: string) => {
  try {
    return /^https?:$/.test(new URL(v).protocol);
  } catch {
    return false;
  }
};

const yes = (message: string) => z.literal("yes", { error: message });

export const pitchApplicationSchema = z
  .object({
    // Founders
    founderNames: req("Founder name(s)", 200),
    email: req("Email address", 254).pipe(z.email("Enter a valid email address.")),
    phone: phone("Phone number"),
    whatsapp: phone("WhatsApp number"),
    // Startup
    startupName: req("Startup name", 120),
    // Ineligible answers fail on the field itself, so the founder sees why at once, not after the whole form.
    cacStatus: z
      .enum(cacStatuses, { error: "Select your CAC status." })
      .refine((v) => v === "Registered with CAC", INELIGIBLE.cacStatus),
    cacNumber: req("CAC registration number", 40),
    cacCertificate: z
      .string({ error: CAC_REQUIRED })
      .min(1, CAC_REQUIRED)
      .superRefine((raw, ctx) => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          ctx.addIssue({ code: "custom", message: CAC_REQUIRED });
          return;
        }
        const r = cacCertificateSchema.safeParse(parsed);
        if (!r.success) ctx.addIssue({ code: "custom", message: r.error.issues[0]?.message ?? CAC_NOT_PDF });
      }),
    startupWebsite: req("Website or social link", 300).refine(
      isHttpUrl,
      "Enter a full link, starting with https://",
    ),
    startupAge: z
      .enum(startupAges, { error: "Select how old your startup is." })
      .refine((v) => v !== "Under 6 months", INELIGIBLE.startupAgeYoung)
      .refine((v) => v !== "More than 5 years", INELIGIBLE.startupAge),
    sector: z.enum(focusSectors, { error: "Select your sector." }),
    licence: z.enum(licenceStatuses).or(z.literal("")).optional(),
    notForProfit: yes("Confirm your startup is a business, not an NGO, church or political campaign."),
    // The business
    problem: long("The problem you solve"),
    solution: long("Your solution"),
    targetMarket: long("Your target market", 10, 800),
    businessModel: long("Your business model"),
    productStage: z
      .enum(productStages, { error: "Select your product stage." })
      .refine((v) => v !== "Idea only, not built yet", INELIGIBLE.productStage),
    validation: z
      .enum(validationTypes, { error: "Select your market validation." })
      .refine((v) => v !== "None yet", INELIGIBLE.validation),
    traction: long("Your traction"),
    // Team
    teamSize: req("Team size", 6).refine(
      (v) => /^\d{1,5}$/.test(v) && Number(v) >= 1,
      "Enter a number, 1 or more.",
    ),
    team: long("Your team", 10, 1000),
    // Funding
    fundingStage: z
      .enum(fundingStages, { error: "Select your funding stage." })
      .refine((v) => v !== "Series A or later", INELIGIBLE.fundingStage),
    fundingBand: z
      .enum(fundingBands, { error: "Select how much you are seeking." })
      .refine((v) => v === "₦10 million to ₦100 million", INELIGIBLE.fundingBand),
    fundingRaised: req("Funding raised so far", 120),
    fundingSought: req("Investment you are seeking", 120),
    useOfFunds: long("What you will use it for"),
    // Pitch
    videoUrl: req("Your pitch video link", 500).refine(
      isHttpUrl,
      "Enter a full link, starting with https://",
    ),
    deck: z
      .string({ error: DECK_REQUIRED })
      .min(1, DECK_REQUIRED)
      .superRefine((raw, ctx) => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          ctx.addIssue({ code: "custom", message: DECK_REQUIRED });
          return;
        }
        const r = deckSchema.safeParse(parsed);
        if (!r.success) ctx.addIssue({ code: "custom", message: r.error.issues[0]?.message ?? DECK_NOT_PDF });
      }),
    deckProblem: yes("Confirm your deck covers the problem."),
    deckSolution: yes("Confirm your deck covers your solution, product or service."),
    deckTraction: yes("Confirm your deck covers your traction and customers."),
    deckTeam: yes("Confirm your deck covers your team."),
    deckInvestment: yes("Confirm your deck covers your investment projection."),
    deckSlides: yes("Confirm your deck is 10 slides or fewer."),
    // Commitments (all required by the brief)
    attendInPerson: yes("Your Founder / CEO must attend in person on 15 March 2027 and pitch if selected."),
    exhibitionFee: yes(
      `The Top 50 must pay the ${pitchFees.exhibitionDisplay} Exhibition Fee by ${pitchDates.exhibitionFee} and exhibit.`,
    ),
    accurate: yes("Please confirm the information is accurate."),
    acceptTerms: yes(TERMS_REQUIRED),
    website: z.string().max(0).optional().or(z.literal("")),
  })
  .superRefine((d, ctx) => {
    // The licence depends on the sector, so it is checked once both are valid.
    if (isRegulatedSector(d.sector)) {
      if (!d.licence)
        ctx.addIssue({
          code: "custom",
          path: ["licence"],
          message: "Tell us if you hold your sector's licence.",
        });
      else if (d.licence === "No, not yet")
        ctx.addIssue({ code: "custom", path: ["licence"], message: INELIGIBLE.licence });
    }
  });

export type PitchApplication = z.infer<typeof pitchApplicationSchema>;

export const emptyPitchApplication: Record<string, string> = {
  founderNames: "",
  email: "",
  phone: "",
  whatsapp: "",
  startupName: "",
  cacStatus: "",
  cacNumber: "",
  cacCertificate: "",
  startupWebsite: "",
  startupAge: "",
  sector: "",
  licence: "",
  notForProfit: "",
  problem: "",
  solution: "",
  targetMarket: "",
  businessModel: "",
  productStage: "",
  validation: "",
  traction: "",
  teamSize: "",
  team: "",
  fundingStage: "",
  fundingBand: "",
  fundingRaised: "",
  fundingSought: "",
  useOfFunds: "",
  videoUrl: "",
  deck: "",
  deckProblem: "",
  deckSolution: "",
  deckTraction: "",
  deckTeam: "",
  deckInvestment: "",
  deckSlides: "",
  attendInPerson: "",
  exhibitionFee: "",
  accurate: "",
  acceptTerms: "",
  website: "",
};

/**
 * What the backend receives: commitments as booleans, team size as a number.
 * `website` is the shared honeypot (the backend's spam trap); the startup's
 * own link travels as `startupWebsite`.
 */
export function pitchPayload(d: PitchApplication): Record<string, unknown> {
  const {
    attendInPerson,
    exhibitionFee,
    accurate,
    acceptTerms,
    teamSize,
    website,
    deck,
    deckProblem,
    deckSolution,
    deckTraction,
    deckTeam,
    deckInvestment,
    deckSlides,
    cacCertificate,
    notForProfit,
    licence,
    ...rest
  } = d;
  const ticks: Record<string, string> = { deckProblem, deckSolution, deckTraction, deckTeam, deckInvestment };
  return {
    ...rest,
    teamSize: Number(teamSize),
    deck: parseDeck(deck),
    deckSlides: deckSlides === "yes",
    cacCertificate: parsePdf(cacCertificate, cacCertificateSchema),
    notForProfit: notForProfit === "yes",
    // Asked only in regulated sectors; sent empty otherwise.
    licence: isRegulatedSector(d.sector) ? (licence ?? "") : "",
    deckCovers: deckAreas.filter((a) => ticks[deckFieldName(a.key)] === "yes").map((a) => a.key),
    attendInPerson: attendInPerson === "yes",
    exhibitionFee: exhibitionFee === "yes",
    accurate: accurate === "yes",
    acceptTerms: acceptTerms === "yes",
    website: website ?? "",
  };
}
