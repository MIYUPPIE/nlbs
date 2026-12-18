import { PRIVACY_PATHS } from "@/lib/privacy";
import { TERMS_PATH } from "@/lib/terms";
import { cn } from "@/lib/utils";

/**
 * "I have read and agree to the Terms & Conditions": the last tick before a
 * registration is submitted (src/lib/terms.ts). The links open in a new tab
 * so nothing typed into the form is lost while reading.
 */
export function TermsConsent({
  checked,
  error,
  onChange,
  onBlur,
  name = "acceptTerms",
  className,
}: {
  checked: boolean;
  error?: string;
  onChange: (name: string, value: string) => void;
  onBlur?: (name: string) => void;
  name?: string;
  className?: string;
}) {
  const id = `f-${name}`;
  return (
    <div data-testid="terms-consent" className={cn("rounded-2xl border border-line bg-white p-5", className)}>
      <div className="flex items-start gap-3">
        <input
          id={id}
          name={name}
          type="checkbox"
          checked={checked}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(name, e.target.checked ? "yes" : "")}
          onBlur={() => onBlur?.(name)}
          className="mt-1 size-5 shrink-0 accent-navy-950"
        />
        <label htmlFor={id} className="text-sm leading-relaxed text-ink">
          I have read and agree to the{" "}
          <a
            href={TERMS_PATH}
            target="_blank"
            rel="noopener"
            data-testid="terms-link"
            className="font-semibold text-navy-700 underline underline-offset-2"
          >
            NLBS 2027 Terms &amp; Conditions
          </a>{" "}
          (registration, refunds, Talent Fund, Pitch Arena, exhibition and data protection) and the{" "}
          <a
            href={PRIVACY_PATHS.privacy}
            target="_blank"
            rel="noopener"
            className="font-semibold text-navy-700 underline underline-offset-2"
          >
            Privacy Policy
          </a>
          .
          <span className="text-gold-ink" aria-hidden="true">
            {" "}
            *
          </span>
        </label>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 pl-8 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
