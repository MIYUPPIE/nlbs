"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, LoaderCircle, Lock } from "lucide-react";
import { focusSectors, pitchContacts, pitchDates, pitchFees } from "@/data/pitch-arena";
import {
  cacStatuses,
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
            label="CAC number or application reference"
            hint="In progress? Give your CAC application reference as proof."
            required
            value={v.cacNumber}
            error={e.cacNumber}
            {...field}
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
          <TextField
            name="fundingSought"
            label="Investment you are seeking"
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
            {pitchDates.top50} and exhibit. We understand that not paying or not preparing means automatic
            disqualification.
          </Commitment>
          <Commitment name="accurate" checked={v.accurate === "yes"} error={e.accurate} {...field}>
            The information in this application is accurate.
          </Commitment>
        </div>
      </fieldset>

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
