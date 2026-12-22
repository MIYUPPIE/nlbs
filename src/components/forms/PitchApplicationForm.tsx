"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, FileText, LoaderCircle, Lock, Upload, X } from "lucide-react";
import {
  deckAreas,
  focusSectors,
  pitchContacts,
  pitchDates,
  pitchFees,
  talentFundFirst,
} from "@/data/pitch-arena";
import {
  CAC_MAX_BYTES,
  CAC_NOT_PDF,
  CAC_TOO_BIG,
  cacCertificateSchema,
  cacStatuses,
  DECK_MAX_BYTES,
  DECK_NOT_PDF,
  DECK_TOO_BIG,
  deckFieldName,
  deckSchema,
  fundingBands,
  fundingStages,
  INELIGIBLE,
  isRegulatedSector,
  licenceStatuses,
  parsePdf,
  pdfFileProblem,
  emptyPitchApplication,
  isPitchOpen,
  pitchApplicationSchema,
  pitchWindow,
  productStages,
  startupAges,
  validationTypes,
} from "@/lib/pitch-form";
import { buttonClasses } from "@/components/ui/GoldButton";
import { Honeypot, SelectField, TextAreaField, TextField } from "@/components/forms/Field";
import { useSubmissionForm } from "@/components/forms/useSubmissionForm";
import { useHydrated } from "@/components/hooks/useHydrated";
import { PrivacyNotice } from "@/components/legal/PrivacyNotice";
import { TermsConsent } from "@/components/legal/TermsConsent";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { sendForm } from "@/lib/outgoing";

const noopSubscribe = () => () => {};

/** The page is static, so the deadline is checked on the visitor's clock. The backend enforces it too. */
function usePitchOpen(): boolean | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => isPitchOpen(Date.now(), process.env.NEXT_PUBLIC_PITCH_APPLICATIONS_OVERRIDE),
    () => null,
  );
}

function Commitment({
  name,
  checked,
  error,
  onChange,
  onBlur,
  children,
}: {
  name: string;
  checked: boolean;
  error?: string;
  onChange: (name: string, value: string) => void;
  onBlur: (name: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          id={`f-${name}`}
          name={name}
          type="checkbox"
          checked={checked}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `f-${name}-error` : undefined}
          onChange={(e) => onChange(name, e.target.checked ? "yes" : "")}
          onBlur={() => onBlur(name)}
          className="mt-1 size-5 shrink-0 accent-navy-950"
        />
        <label htmlFor={`f-${name}`} className="text-sm leading-relaxed text-ink">
          {children}
          <span className="text-gold-ink" aria-hidden="true">
            {" "}
            *
          </span>
        </label>
      </div>
      {error && (
        <p id={`f-${name}-error`} className="mt-1.5 pl-8 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Reads a chosen file as base64 (no data: prefix). */
function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type PdfSpec = {
  /** Form field name; the input id is f-<name>. */
  name: "deck" | "cacCertificate";
  label: string;
  maxBytes: number;
  notPdf: string;
  tooBig: string;
  schema: typeof deckSchema | typeof cacCertificateSchema;
  choose: string;
  hint: string;
  removeLabel: string;
};

const DECK: PdfSpec = {
  name: "deck",
  label: "Pitch deck",
  maxBytes: DECK_MAX_BYTES,
  notPdf: DECK_NOT_PDF,
  tooBig: DECK_TOO_BIG,
  schema: deckSchema,
  choose: "Choose your deck (PDF)",
  hint: "10 slides or fewer. Export it from PowerPoint, Keynote or Google Slides as a PDF. It must cover the five areas below.",
  removeLabel: "Remove the deck",
};

const CAC_CERTIFICATE: PdfSpec = {
  name: "cacCertificate",
  label: "CAC certificate",
  maxBytes: CAC_MAX_BYTES,
  notPdf: CAC_NOT_PDF,
  tooBig: CAC_TOO_BIG,
  schema: cacCertificateSchema,
  choose: "Choose your CAC certificate (PDF)",
  hint: "Download it from the CAC portal, or scan it to PDF.",
  removeLabel: "Remove the CAC certificate",
};

/**
 * One PDF upload (the deck, or the CAC certificate). Stored in the form as a
 * JSON string (src/lib/pitch-form.ts parsePdf). Checks type and size before
 * reading, so a 40 MB file is refused at once instead of freezing the page.
 */
function PdfUpload({
  spec,
  value,
  error,
  className,
  onChange,
  onError,
}: {
  spec: PdfSpec;
  value: string;
  error?: string;
  className?: string;
  onChange: (name: string, value: string) => void;
  onError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const file = parsePdf(value, spec.schema);
  const id = `f-${spec.name}`;

  const pick = async (picked: File | undefined) => {
    if (!picked) return;
    const problem = pdfFileProblem(picked, spec.maxBytes, spec.notPdf, spec.tooBig);
    if (problem) {
      onError(problem);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setReading(true);
    try {
      const data = await readBase64(picked);
      onChange(
        spec.name,
        JSON.stringify({ name: picked.name, type: "application/pdf", size: picked.size, data }),
      );
    } catch {
      onError("We could not read that file. Please try again.");
    } finally {
      setReading(false);
    }
  };

  return (
    <div data-testid={`${spec.name === "deck" ? "deck" : "cac-certificate"}-upload`} className={className}>
      <p className="mb-2 text-sm font-semibold text-navy-950">
        {spec.label}{" "}
        <span className="font-normal text-muted">
          (PDF, max {Math.round(spec.maxBytes / 1024 / 1024)} MB)
        </span>
        <span className="text-gold-ink" aria-hidden="true">
          {" "}
          *
        </span>
      </p>
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-ivory px-4 py-3">
          <FileText aria-hidden="true" className="size-5 text-gold-ink" />
          <span
            className="min-w-0 flex-1 truncate text-sm text-navy-950"
            data-testid={spec.name === "deck" ? "deck-name" : "cac-certificate-name"}
          >
            {file.name}
          </span>
          <span className="text-xs text-muted">{Math.ceil(file.size / 1024)} KB</span>
          <button
            type="button"
            onClick={() => {
              onChange(spec.name, "");
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-white hover:text-navy-950"
          >
            <X aria-hidden="true" className="size-4" />
            <span className="sr-only">{spec.removeLabel}</span>
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-sm font-semibold text-navy-950 hover:border-gold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-navy-700/30",
            error ? "border-red-600" : "border-navy-950/25",
          )}
        >
          {reading ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-gold-ink" />
          ) : (
            <Upload aria-hidden="true" className="size-4 text-gold-ink" />
          )}
          {reading ? "Reading your file…" : spec.choose}
          <input
            ref={inputRef}
            id={id}
            name={spec.name}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : `${id}-hint`}
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </label>
      )}
      <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
        {spec.hint}
      </p>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

function Legend({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <legend className="flex items-center gap-3 font-display text-2xl text-navy-950">
      <span className="flex size-8 items-center justify-center rounded-full bg-navy-950 text-sm font-semibold text-gold">
        {n}
      </span>
      {children}
    </legend>
  );
}

export function PitchApplicationForm() {
  const open = usePitchOpen();
  if (open === null) {
    return (
      <div className="rounded-3xl border border-line bg-white p-8 text-muted sm:p-12" aria-busy="true">
        Loading the application form…
      </div>
    );
  }
  if (!open) {
    return (
      <div data-pitch="closed" className="rounded-3xl border border-line bg-white p-8 sm:p-12">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-navy-950 text-gold">
          <Lock aria-hidden="true" className="size-6" />
        </span>
        <h2 className="mt-6 font-display text-4xl text-navy-950">Pitch Arena applications are closed</h2>
        <p className="mt-3 max-w-lg text-muted">
          {pitchWindow.closed} {pitchDates.noLate} The Top 50 are announced on {pitchDates.top50}.
        </p>
      </div>
    );
  }
  return <OpenForm />;
}

function OpenForm() {
  const { formRef, ...form } = useSubmissionForm(pitchApplicationSchema, emptyPitchApplication, (v) =>
    sendForm("pitch", v),
  );
  const hydrated = useHydrated();
  const successRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (form.status === "success") successRef.current?.focus();
  }, [form.status]);

  if (form.status === "success") {
    return (
      <div
        role="status"
        data-pitch="received"
        className="rounded-3xl border border-gold/50 bg-white p-8 sm:p-12"
      >
        <CircleCheck aria-hidden="true" className="size-10 text-gold-ink" />
        <h2 ref={successRef} tabIndex={-1} className="mt-5 font-display text-4xl text-navy-950 outline-none">
          Application received
        </h2>
        <p className="mt-3 max-w-lg text-muted">
          Thank you. {form.values.startupName} is in the NLBS 2027 Pitch Arena screening. The Top 50 are
          announced on {pitchDates.top50}; we will contact{" "}
          <strong className="text-navy-950">{form.values.email}</strong> and your WhatsApp number.
        </p>
        <p className="mt-4 text-sm text-muted">
          Reference <span className="font-mono font-semibold text-navy-950">{form.reference}</span>
        </p>
      </div>
    );
  }

  const field = { onChange: form.setField, onBlur: form.blurField };
  const v = form.values;
  const e = form.errors;
  const submitting = form.status === "submitting";

  return (
    <form
      ref={formRef}
      method="post"
      noValidate
      onSubmit={form.onSubmit}
      data-pitch="open"
      className="relative rounded-3xl border border-line bg-white p-6 sm:p-10"
    >
      <h2 className="font-display text-4xl text-navy-950">Pitch Arena application</h2>
      <p className="mt-2 text-sm text-muted">
        Free to apply. Deadline: {pitchDates.deadline}. Fields marked * are required.
      </p>
      {form.formError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <p>{form.formError}</p>
        </div>
      )}

      <fieldset className="mt-10 space-y-6">
        <Legend n={1}>Founders</Legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            name="founderNames"
            label="Founder name(s)"
            autoComplete="name"
            required
            value={v.founderNames}
            error={e.founderNames}
            className="sm:col-span-2"
            {...field}
          />
          <TextField
            name="email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={v.email}
            error={e.email}
            {...field}
          />
          <TextField
            name="phone"
            label="Phone number"
            type="tel"
            autoComplete="tel"
            required
            value={v.phone}
            error={e.phone}
            {...field}
          />
          <TextField
            name="whatsapp"
            label="WhatsApp number"
            type="tel"
            required
            value={v.whatsapp}
            error={e.whatsapp}
            {...field}
          />
        </div>
      </fieldset>

      <fieldset className="mt-12 space-y-6">
        <Legend n={2}>Startup</Legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            name="startupName"
            label="Startup name"
            autoComplete="organization"
            required
            value={v.startupName}
            error={e.startupName}
            {...field}
          />
          <TextField
            name="startupWebsite"
            label="Website or social link"
            hint="Your website, LinkedIn, Instagram or X page."
            required
            value={v.startupWebsite}
            error={e.startupWebsite}
            {...field}
          />
          <SelectField
            name="cacStatus"
            label="CAC registration"
            required
            options={cacStatuses}
            placeholder="Select"
            value={v.cacStatus}
            error={e.cacStatus}
            {...field}
          />
          <TextField
            name="cacNumber"
            label="CAC registration number"
            hint="Your RC or BN number."
            required
            value={v.cacNumber}
            error={e.cacNumber}
            {...field}
          />
          {v.cacStatus && v.cacStatus !== "Registered with CAC" && (
            <p className="text-sm text-muted sm:col-span-2" data-testid="talent-fund-first">
              {talentFundFirst}{" "}
              <Link
                href="/talentnigeria20"
                className="font-semibold text-navy-700 underline underline-offset-2"
              >
                Apply for the Talent Fund
              </Link>
            </p>
          )}
          <PdfUpload
            spec={CAC_CERTIFICATE}
            value={v.cacCertificate}
            error={e.cacCertificate}
            className="sm:col-span-2"
            onChange={form.setField}
            onError={(message) => form.setErrors((old) => ({ ...old, cacCertificate: message }))}
          />
          <SelectField
            name="startupAge"
            label="How old is your startup?"
            required
            options={startupAges}
            placeholder="Select"
            value={v.startupAge}
            error={e.startupAge}
            {...field}
          />
          <SelectField
            name="sector"
            label="Sector"
            required
            options={focusSectors}
            placeholder="Select your focus sector"
            value={v.sector}
            error={e.sector}
            {...field}
          />
          {isRegulatedSector(v.sector) && (
            <SelectField
              name="licence"
              label="Do you hold the licence or approval your sector needs?"
              hint="Fintech, health and education are regulated, for example by the CBN, NAFDAC or the Ministry of Education."
              required
              options={licenceStatuses}
              placeholder="Select"
              value={v.licence}
              error={e.licence}
              className="sm:col-span-2"
              {...field}
            />
          )}
          {isRegulatedSector(v.sector) && v.licence === "No, not yet" && !e.licence && (
            <p className="text-sm font-medium text-red-700 sm:col-span-2" data-testid="licence-needed">
              {INELIGIBLE.licence}
            </p>
          )}
        </div>
        <div className="rounded-2xl bg-ivory p-5">
          <Commitment
            name="notForProfit"
            checked={v.notForProfit === "yes"}
            error={e.notForProfit}
            {...field}
          >
            We are a business. We are not an NGO, a church or other religious body, or a political campaign.
          </Commitment>
        </div>
      </fieldset>

      <fieldset className="mt-12 space-y-6">
        <Legend n={3}>The business</Legend>
        <div className="grid gap-6">
          <TextAreaField
            name="problem"
            label="The problem you solve"
            required
            rows={3}
            value={v.problem}
            error={e.problem}
            {...field}
          />
          <TextAreaField
            name="solution"
            label="Your solution"
            required
            rows={3}
            value={v.solution}
            error={e.solution}
            {...field}
          />
          <TextAreaField
            name="targetMarket"
            label="Target market"
            hint="Who are your customers, and how big is the market?"
            required
            rows={2}
            value={v.targetMarket}
            error={e.targetMarket}
            {...field}
          />
          <TextAreaField
            name="businessModel"
            label="Business model: how you make money"
            required
            rows={3}
            value={v.businessModel}
            error={e.businessModel}
            {...field}
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <SelectField
              name="productStage"
              label="Product stage"
              required
              options={productStages}
              placeholder="Select"
              value={v.productStage}
              error={e.productStage}
              {...field}
            />
            <SelectField
              name="validation"
              label="Market validation"
              required
              options={validationTypes}
              placeholder="Select your strongest proof"
              value={v.validation}
              error={e.validation}
              {...field}
            />
          </div>
          <TextAreaField
            name="traction"
            label="Traction: customers, revenue, pilots, partnerships"
            required
            rows={3}
            value={v.traction}
            error={e.traction}
            {...field}
          />
        </div>
      </fieldset>

      <fieldset className="mt-12 space-y-6">
        <Legend n={4}>Team and funding</Legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            name="teamSize"
            label="Team size"
            inputMode="numeric"
            required
            value={v.teamSize}
            error={e.teamSize}
            {...field}
          />
          <TextField
            name="fundingRaised"
            label="Funding raised so far"
            hint="Amount and source, for example a grant or an angel round. None yet is fine."
            required
            value={v.fundingRaised}
            error={e.fundingRaised}
            {...field}
          />
          <TextAreaField
            name="team"
            label="Founders and key roles"
            required
            rows={3}
            value={v.team}
            error={e.team}
            className="sm:col-span-2"
            {...field}
          />
          <SelectField
            name="fundingStage"
            label="Funding stage"
            required
            options={fundingStages}
            placeholder="Select"
            value={v.fundingStage}
            error={e.fundingStage}
            {...field}
          />
          <SelectField
            name="fundingBand"
            label="How much are you seeking?"
            hint="Investment or partnership."
            required
            options={fundingBands}
            placeholder="Select"
            value={v.fundingBand}
            error={e.fundingBand}
            {...field}
          />
          <TextField
            name="fundingSought"
            label="Investment you are seeking"
            hint="The amount and the kind of deal, for example ₦50 million for equity."
            required
            value={v.fundingSought}
            error={e.fundingSought}
            className="sm:col-span-2"
            {...field}
          />
          <TextAreaField
            name="useOfFunds"
            label="What you will use it for"
            required
            rows={3}
            value={v.useOfFunds}
            error={e.useOfFunds}
            className="sm:col-span-2"
            {...field}
          />
        </div>
      </fieldset>

      <fieldset className="mt-12 space-y-6">
        <Legend n={5}>Pitch video and commitments</Legend>
        <TextField
          name="videoUrl"
          label="2-minute pitch video link"
          hint="A phone video is fine: clear audio, founder speaking. Upload it to YouTube (unlisted), Google Drive, Loom, Instagram or TikTok, make it viewable, and paste the link."
          required
          value={v.videoUrl}
          error={e.videoUrl}
          {...field}
        />
        <PdfUpload
          spec={DECK}
          value={v.deck}
          error={e.deck}
          onChange={form.setField}
          onError={(message) => form.setErrors((old) => ({ ...old, deck: message }))}
        />
        <fieldset className="space-y-4 rounded-2xl bg-ivory p-5" data-testid="deck-areas">
          <legend className="sr-only">What your deck covers</legend>
          <p className="text-sm font-semibold text-navy-950">Our deck covers all five areas:</p>
          {deckAreas.map((a) => {
            const name = deckFieldName(a.key);
            return (
              <Commitment key={a.key} name={name} checked={v[name] === "yes"} error={e[name]} {...field}>
                <strong className="font-semibold text-navy-950">{a.label}.</strong> {a.detail}
              </Commitment>
            );
          })}
          <Commitment name="deckSlides" checked={v.deckSlides === "yes"} error={e.deckSlides} {...field}>
            <strong className="font-semibold text-navy-950">10 slides or fewer.</strong> Investors read short
            decks.
          </Commitment>
        </fieldset>
        <div className="space-y-4 rounded-2xl bg-ivory p-5">
          <Commitment
            name="attendInPerson"
            checked={v.attendInPerson === "yes"}
            error={e.attendInPerson}
            {...field}
          >
            Our Founder / CEO will attend NLBS 2027 in person on 15 March 2027 in Lagos, and will pitch live
            if we are selected for the Top 10. No proxy pitching.
          </Commitment>
          <Commitment
            name="exhibitionFee"
            checked={v.exhibitionFee === "yes"}
            error={e.exhibitionFee}
            {...field}
          >
            If we are selected for the Top 50, we will pay the {pitchFees.exhibitionDisplay} Exhibition Fee by{" "}
            {pitchDates.exhibitionFee} and exhibit. We understand there is no extension and no late payment:
            an unpaid slot goes to a waitlisted startup.
          </Commitment>
          <Commitment name="accurate" checked={v.accurate === "yes"} error={e.accurate} {...field}>
            The information in this application is accurate.
          </Commitment>
        </div>
      </fieldset>

      <TermsConsent className="mt-10" checked={v.acceptTerms === "yes"} error={e.acceptTerms} {...field} />

      <Honeypot value={v.website} onChange={(val) => form.setField("website", val)} />

      <div className="mt-10 flex flex-col gap-5 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <PrivacyNotice
          id="pitch-note"
          purpose={`Your details are used only to screen your application, run the Pitch Arena and, if you are selected, share your profile with attending investors. Questions: ${pitchContacts.email}.`}
        />
        <button
          type="submit"
          disabled={submitting || !hydrated}
          className={buttonClasses(
            "gold",
            "lg",
            "w-full shrink-0 disabled:cursor-wait disabled:opacity-80 sm:w-auto",
          )}
        >
          {submitting ? (
            <>
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Sending your application…
            </>
          ) : (
            "Submit application"
          )}
        </button>
      </div>
    </form>
  );
}
