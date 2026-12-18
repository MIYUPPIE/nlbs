import { LEGAL, PRIVACY_PATHS } from "@/lib/privacy";

/**
 * NLBS 2027 Terms & Conditions acceptance (convener, 18 Dec 2026): ticked
 * before any registration is submitted (delegate registration, Talent Fund,
 * Startup Pitch Arena, partner / sponsorship), for the Nigeria Data
 * Protection Act, the Federal Competition and Consumer Protection Act and
 * SON.
 *
 * Each of those forms sends `acceptTerms: true`; every form sends
 * `termsVersion` (the version of the terms shown, the same dated version as
 * the legal pages in src/data/legal.json). The backend refuses a browser
 * submission of those forms without acceptTerms and stores
 * meta.terms_version and meta.terms_accepted_at.
 */
export const TERMS_VERSION = LEGAL.version;
export const TERMS_PATH = PRIVACY_PATHS.terms;
export const TERMS_TITLE = LEGAL.docs.terms.title;
export const TERMS_REQUIRED = "Please read and agree to the Terms & Conditions before you submit.";
