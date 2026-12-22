/**
 * Convener, 18 Dec 2026: every startup in the Pitch Arena uploads a deck
 * covering five areas: problem, solution/product/service, traction/customer,
 * team and investment projection.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applicationAsks, deckAreas } from "@/data/pitch-arena";
import {
  DECK_FIELDS,
  DECK_MAX_BYTES,
  DECK_NOT_PDF,
  DECK_REQUIRED,
  DECK_TOO_BIG,
  deckFileProblem,
  parseDeck,
  pitchApplicationSchema,
} from "@/lib/pitch-form";
import { prepare } from "@/lib/outgoing";
import { validDeck, validPitch } from "./fixtures";

const errs = (input: unknown) => {
  const r = pitchApplicationSchema.safeParse(input);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
};

describe("pitch deck", () => {
  it("names the five areas the convener asked for, in order", () => {
    expect(deckAreas.map((a) => a.key)).toEqual(["problem", "solution", "traction", "team", "investment"]);
    expect(deckAreas.map((a) => a.label)).toEqual([
      "Problem",
      "Solution, product or service",
      "Traction and customers",
      "Team",
      "Investment projection",
    ]);
    expect(applicationAsks.some((a) => /pitch deck: 10 slides or fewer, as a PDF up to 5 MB/.test(a))).toBe(
      true,
    );
  });

  it("is required", () => {
    expect(errs({ ...validPitch, deck: "" }).deck).toBe(DECK_REQUIRED);
    expect(errs({ ...validPitch, deck: "not json" }).deck).toBe(DECK_REQUIRED);
  });

  it("must be a PDF of 5 MB or less", () => {
    const notPdf = { ...validDeck, data: Buffer.from("hello").toString("base64") };
    expect(errs({ ...validPitch, deck: JSON.stringify(notPdf) }).deck).toBe(DECK_NOT_PDF);
    expect(
      errs({ ...validPitch, deck: JSON.stringify({ ...validDeck, type: "application/vnd.ms-powerpoint" }) })
        .deck,
    ).toBe(DECK_NOT_PDF);
    expect(
      errs({ ...validPitch, deck: JSON.stringify({ ...validDeck, size: DECK_MAX_BYTES + 1 }) }).deck,
    ).toBe(DECK_TOO_BIG);
  });

  it("refuses a file before reading it when it is not a PDF or too big", () => {
    expect(deckFileProblem({ name: "deck.pptx", type: "application/vnd.ms-powerpoint", size: 100 })).toBe(
      DECK_NOT_PDF,
    );
    expect(deckFileProblem({ name: "deck.pdf", type: "application/pdf", size: DECK_MAX_BYTES + 1 })).toBe(
      DECK_TOO_BIG,
    );
    expect(deckFileProblem({ name: "deck.pdf", type: "application/pdf", size: DECK_MAX_BYTES })).toBeNull();
    expect(deckFileProblem({ name: "DECK.PDF", type: "", size: 10 })).toBeNull(); // some phones send no type
  });

  it("needs a tick for every one of the five areas", () => {
    for (const f of DECK_FIELDS) {
      expect(errs({ ...validPitch, [f]: "" })[f], f).toBeTruthy();
    }
  });

  it("travels to the backend as the file object and the list of areas covered", () => {
    const p = prepare.pitch(validPitch);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.fields.deck).toEqual(validDeck);
    expect(p.fields.deckCovers).toEqual(["problem", "solution", "traction", "team", "investment"]);
    for (const f of DECK_FIELDS) expect(p.fields, f).not.toHaveProperty(f);
    expect(parseDeck(JSON.stringify(validDeck))).toEqual(validDeck);
    expect(parseDeck("")).toBeNull();
  });

  const BACKEND = join(
    __dirname,
    "..",
    "..",
    "central-backend",
    "services",
    "api",
    "app",
    "Forms",
    "Nlbs",
    "PitchApplicationForm.php",
  );
  it.skipIf(!existsSync(BACKEND))("matches the backend's areas and size cap", () => {
    const php = readFileSync(BACKEND, "utf8");
    for (const a of deckAreas) expect(php).toContain(`'${a.key}' => '${a.label}'`);
    expect(php).toContain("DECK_MAX_BYTES = 5 * 1024 * 1024");
    expect(DECK_MAX_BYTES).toBe(5 * 1024 * 1024);
  });

  it("the pitch form shows the upload, the five ticks and the terms box", () => {
    const form = readFileSync(
      join(__dirname, "..", "src", "components", "forms", "PitchApplicationForm.tsx"),
      "utf8",
    );
    expect(form).toContain("spec={DECK}");
    expect(form).toContain("spec={CAC_CERTIFICATE}");
    expect(form).toContain("deckAreas.map");
    expect(form).toContain("<TermsConsent");
  });
});
