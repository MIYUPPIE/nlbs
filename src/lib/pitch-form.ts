import { z } from "zod";
import { focusSectors, pitchDates, pitchFees } from "@/data/pitch-arena";

/**
 * NLBS 2027 Pitch Arena application (form key `pitch`). Applications are open
 * now and close at the end of 28 February 2027, Lagos time (00:00 on 1 March).
 * The central backend (app/Forms/Nlbs/PitchApplicationForm.php) validates the
 * same fields and refuses applications after the same instant
 * (config central.nlbs_pitch.closes); tests/pitch-arena.test.ts compares them.
 *
 * The 2-minute pitch video is a link (YouTube unlisted, Google Drive, Loom,
 * Instagram or TikTok): phone video files exceed what the site can accept.
 */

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

export const startupAges = ["Under 1 year", "1 to 2 years", "3 to 5 years", "More than 5 years"] as const;
export const cacStatuses = ["Registered with CAC", "CAC registration in progress"] as const;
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
  startupAge: "The Pitch Arena is for startups between 0 and 5 years old.",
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
    cacStatus: z.enum(cacStatuses, { error: "Select your CAC status." }),
    cacNumber: req("CAC number or application reference", 40),
    startupWebsite: req("Website or social link", 300).refine(
      isHttpUrl,
      "Enter a full link, starting with https://",
    ),
    startupAge: z.enum(startupAges, { error: "Select how old your startup is." }),
    sector: z.enum(focusSectors, { error: "Select your sector." }),
    // The business
    problem: long("The problem you solve"),
    solution: long("Your solution"),
    targetMarket: long("Your target market", 10, 800),
    businessModel: long("Your business model"),
    productStage: z.enum(productStages, { error: "Select your product stage." }),
    validation: z.enum(validationTypes, { error: "Select your market validation." }),
    traction: long("Your traction"),
    // Team
    teamSize: req("Team size", 6).refine(
      (v) => /^\d{1,5}$/.test(v) && Number(v) >= 1,
      "Enter a number, 1 or more.",
    ),
    team: long("Your team", 10, 1000),
    // Funding
    fundingRaised: req("Funding raised so far", 120),
    fundingSought: req("Investment you are seeking", 120),
    useOfFunds: long("What you will use it for"),
    // Pitch
    videoUrl: req("Your pitch video link", 500).refine(
      isHttpUrl,
      "Enter a full link, starting with https://",
    ),
    // Commitments (all required by the brief)
    attendInPerson: yes("Your Founder / CEO must attend in person on 15 March 2027 and pitch if selected."),
    exhibitionFee: yes(`The Top 50 must pay the ${pitchFees.exhibitionDisplay} Exhibition Fee and exhibit.`),
    accurate: yes("Please confirm the information is accurate."),
    website: z.string().max(0).optional().or(z.literal("")),
  })
  .superRefine((d, ctx) => {
    if (d.startupAge === "More than 5 years")
      ctx.addIssue({ code: "custom", path: ["startupAge"], message: INELIGIBLE.startupAge });
    if (d.productStage === "Idea only, not built yet")
      ctx.addIssue({ code: "custom", path: ["productStage"], message: INELIGIBLE.productStage });
    if (d.validation === "None yet")
      ctx.addIssue({ code: "custom", path: ["validation"], message: INELIGIBLE.validation });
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
  startupWebsite: "",
  startupAge: "",
  sector: "",
  problem: "",
  solution: "",
  targetMarket: "",
  businessModel: "",
  productStage: "",
  validation: "",
  traction: "",
  teamSize: "",
  team: "",
  fundingRaised: "",
  fundingSought: "",
  useOfFunds: "",
  videoUrl: "",
  attendInPerson: "",
  exhibitionFee: "",
  accurate: "",
  website: "",
};

/**
 * What the backend receives: commitments as booleans, team size as a number.
 * `website` is the shared honeypot (the backend's spam trap); the startup's
 * own link travels as `startupWebsite`.
 */
export function pitchPayload(d: PitchApplication): Record<string, unknown> {
  const { attendInPerson, exhibitionFee, accurate, teamSize, website, ...rest } = d;
  return {
    ...rest,
    teamSize: Number(teamSize),
    attendInPerson: attendInPerson === "yes",
    exhibitionFee: exhibitionFee === "yes",
    accurate: accurate === "yes",
    website: website ?? "",
  };
}
