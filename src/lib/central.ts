import type { Checkout, SubmissionResponse } from "@/lib/forms";
import { PRIVACY_VERSION } from "@/lib/privacy";
import { TERMS_VERSION } from "@/lib/terms";

/**
 * Sends a form straight from the visitor's browser to the central backend
 * (central-backend, contracts/submissions.v1.md). The site is a static export
 * with no server of its own, so this replaces the old /api routes.
 *
 *   NEXT_PUBLIC_CENTRAL_API_URL   e.g. https://api.nlbs.com.ng
 *   NEXT_PUBLIC_CENTRAL_SITE_KEY  the NLBS public key (pk_...). Public by
 *                                 design: the backend only accepts it from
 *                                 the site's own origins, rate-limited.
 *
 * Both are baked in at build time. Without them the forms say they are not
 * open yet rather than pretending to succeed.
 */

export type CentralForm =
  "registration" | "enquiry" | "talent" | "sponsor" | "university" | "privacy" | "pitch";

export type CentralConfig = { apiUrl: string; siteKey: string };

export function centralConfig(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_CENTRAL_API_URL: process.env.NEXT_PUBLIC_CENTRAL_API_URL,
    NEXT_PUBLIC_CENTRAL_SITE_KEY: process.env.NEXT_PUBLIC_CENTRAL_SITE_KEY,
  },
): CentralConfig | null {
  const apiUrl = env.NEXT_PUBLIC_CENTRAL_API_URL?.trim().replace(/\/+$/, "");
  const siteKey = env.NEXT_PUBLIC_CENTRAL_SITE_KEY?.trim();
  if (!apiUrl || !siteKey || !/^https?:\/\//.test(apiUrl) || !siteKey.startsWith("pk_")) return null;
  return { apiUrl, siteKey };
}

export const NOT_OPEN: Record<CentralForm, string> = {
  registration: "Online registration is not open yet. Please check back soon.",
  enquiry: "The contact form is not open yet. Please email us instead.",
  talent: "Online applications are not open yet. Please check back soon.",
  sponsor: "The partner form is not connected yet. Please contact the convener's office.",
  university: "The confirmation form is not connected yet. Please email info@nlbs.com.ng instead.",
  privacy: "The privacy request form is not connected yet. Please email our Data Protection Officer instead.",
  pitch: "Pitch Arena applications are not connected yet. Please email info@nlbs.com.ng instead.",
};

const GENERIC = "We could not send your submission. Please try again in a moment.";

/** Human message for statuses the backend answers without a useful error. */
function messageFor(status: number, form: CentralForm): string {
  if (status === 429) return "Too many attempts from your connection. Please wait a minute and try again.";
  if (status === 413) return "Your submission is too large. Please use a smaller file.";
  if (status === 401 || status === 404) return NOT_OPEN[form];
  return GENERIC;
}

export async function submitToCentral(
  form: CentralForm,
  fields: Record<string, unknown>,
  config: CentralConfig | null = centralConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<SubmissionResponse> {
  if (!config) return { ok: false, error: NOT_OPEN[form] };

  let res: Response;
  try {
    res = await fetchImpl(`${config.apiUrl}/api/v1/submissions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Site-Key": config.siteKey,
      },
      // privacyVersion: the privacy policy shown to the visitor (stored as proof of notice).
      // termsVersion: the Terms & Conditions shown; stored with the acceptance on forms that require it.
      body: JSON.stringify({ ...fields, form, privacyVersion: PRIVACY_VERSION, termsVersion: TERMS_VERSION }),
    });
  } catch {
    return { ok: false, error: "We could not reach the server. Check your connection and try again." };
  }

  const data = (await res.json().catch(() => null)) as {
    ok?: unknown;
    reference?: unknown;
    error?: unknown;
    fieldErrors?: unknown;
    payment?: unknown;
    paymentError?: unknown;
    payUrl?: unknown;
  } | null;

  if (res.ok && data?.ok === true && typeof data.reference === "string") {
    if (!("payment" in data)) return { ok: true, reference: data.reference };
    const payment = asCheckout(data.payment);
    const payUrl =
      typeof data.payUrl === "string" && /^https:\/\//.test(data.payUrl) ? data.payUrl : undefined;
    return {
      ok: true,
      reference: data.reference,
      payment,
      ...(payUrl ? { payUrl } : {}),
      ...(payment
        ? {}
        : { paymentError: typeof data.paymentError === "string" ? data.paymentError : PAY_UNAVAILABLE }),
    };
  }
  if (res.status === 422 && data && typeof data.fieldErrors === "object" && data.fieldErrors) {
    return {
      ok: false,
      error: typeof data.error === "string" ? data.error : "Please correct the highlighted fields.",
      fieldErrors: data.fieldErrors as Record<string, string>,
    };
  }
  // 403 carries a meaningful message for closed windows ("Applications ... have closed").
  if (res.status === 403 && typeof data?.error === "string" && !/origin|browser|inactive/i.test(data.error)) {
    return { ok: false, error: data.error };
  }
  return { ok: false, error: messageFor(res.status, form) };
}

export type UniversityStat = {
  slug: string;
  status: "invited" | "received" | "confirmed";
  applications: number;
};

/**
 * Each invited university's status and how many Talent Fund applications name
 * it (GET /api/v1/talent/universities, aggregates only). Null when the backend
 * is unreachable or not configured: the pages then say so instead of showing
 * a number.
 */
export async function fetchUniversityStats(
  config: CentralConfig | null = centralConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<Map<string, UniversityStat> | null> {
  if (!config) return null;
  try {
    const res = await fetchImpl(`${config.apiUrl}/api/v1/talent/universities`, {
      headers: { Accept: "application/json", "X-Site-Key": config.siteKey },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: unknown; universities?: unknown };
    if (data.ok !== true || !Array.isArray(data.universities)) return null;
    const out = new Map<string, UniversityStat>();
    for (const u of data.universities as UniversityStat[]) {
      if (
        typeof u?.slug === "string" &&
        ["invited", "received", "confirmed"].includes(u.status) &&
        Number.isInteger(u.applications) &&
        u.applications >= 0
      )
        out.set(u.slug, { slug: u.slug, status: u.status, applications: u.applications });
    }
    return out;
  } catch {
    return null;
  }
}

// ---- Delegate classes ------------------------------------------------------

export const PAY_UNAVAILABLE =
  "Your registration is saved, but the payment page could not open. Use the pay link below, or try again in a minute.";

/** Only an https Paystack checkout is ever followed: the browser is sent there with the payer's money. */
export function asCheckout(raw: unknown): Checkout | null {
  const p = raw as { url?: unknown; amount?: unknown; currency?: unknown } | null;
  if (!p || typeof p.url !== "string" || !Number.isInteger(p.amount) || typeof p.currency !== "string")
    return null;
  let url: URL;
  try {
    url = new URL(p.url);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !/(^|\.)paystack\.(com|co)$/.test(url.hostname)) return null;
  return { url: p.url, amount: p.amount as number, currency: p.currency };
}

export type ClassAvailability = { key: string; left: number; open: boolean };

/**
 * Which classes can still be bought (GET /api/v1/nlbs/classes, counts only).
 * Null when the backend cannot be reached: the form then shows every open
 * class and the backend still refuses a full one.
 */
export async function fetchClassAvailability(
  config: CentralConfig | null = centralConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<Map<string, ClassAvailability> | null> {
  if (!config) return null;
  try {
    const res = await fetchImpl(`${config.apiUrl}/api/v1/nlbs/classes`, {
      headers: { Accept: "application/json", "X-Site-Key": config.siteKey },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: unknown; classes?: unknown };
    if (data.ok !== true || !Array.isArray(data.classes)) return null;
    const out = new Map<string, ClassAvailability>();
    for (const c of data.classes as ClassAvailability[]) {
      if (typeof c?.key === "string" && Number.isInteger(c.left) && typeof c.open === "boolean") {
        out.set(c.key, { key: c.key, left: c.left, open: c.open });
      }
    }
    return out;
  } catch {
    return null;
  }
}

// ---- Dashboard blog posts ---------------------------------------------------

/**
 * A post staff published in the dashboard (NLBS > Blog posts), read from
 * GET /api/v1/posts and GET /api/v1/posts/{slug} (central-backend
 * contracts/posts.v1.md). Plain text: `body` is paragraphs, rendered as text.
 */
export type DashboardPost = {
  slug: string;
  title: string;
  summary: string;
  tag: string;
  /** ISO time from the backend (Lagos offset). */
  publishedAt: string;
  /** Lagos calendar date, YYYY-MM-DD. */
  date: string;
  /** "19 December 2026", like the built-in posts. */
  dateDisplay: string;
  body: string[];
  cta?: { label: string; href: string };
  /** The flyer, shown whole on the list card and at the top of the post. */
  cover?: PostPicture;
  /** More pictures, shown after the text (0 to 8). */
  images?: PostPicture[];
  /** Files staff attached, such as a PDF programme (0 to 5). */
  attachments?: PostAttachment[];
};

/** A picture on the API's own host. Width and height are set when the backend could read them. */
export type PostPicture = { url: string; alt: string; width?: number; height?: number };

export type PostAttachment = { url: string; name: string; type: string; bytes: number };

export const MAX_POST_IMAGES = 8;
export const MAX_POST_ATTACHMENTS = 5;

/**
 * True for a media link the site may load: an absolute URL on the API's own
 * origin, under /blog-media/, with https (plain http only for a localhost API,
 * as in e2e). Anything else (another host, javascript:, data:, credentials in
 * the URL) is dropped.
 */
export function isSafeMediaUrl(url: unknown, apiUrl: string | undefined): url is string {
  if (typeof url !== "string" || url.length > 500 || !apiUrl) return false;
  try {
    const u = new URL(url);
    const api = new URL(apiUrl);
    const local = api.hostname === "localhost" || api.hostname === "127.0.0.1";
    return (
      (u.protocol === "https:" || (local && u.protocol === "http:")) &&
      u.origin === api.origin &&
      u.username === "" &&
      u.password === "" &&
      u.pathname.startsWith("/blog-media/")
    );
  } catch {
    return false;
  }
}

const pixels = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 20000 ? v : undefined;

function parsePicture(raw: unknown, apiUrl: string | undefined): PostPicture | undefined {
  const m = raw as Record<string, unknown> | null;
  if (!m || typeof m !== "object" || !isSafeMediaUrl(m.url, apiUrl) || !text(m.alt, 250)) return undefined;
  const width = pixels(m.width);
  const height = pixels(m.height);
  return {
    url: m.url,
    alt: m.alt.trim(),
    ...(width && height ? { width, height } : {}),
  };
}

function parseAttachment(raw: unknown, apiUrl: string | undefined): PostAttachment | undefined {
  const m = raw as Record<string, unknown> | null;
  if (!m || typeof m !== "object" || !isSafeMediaUrl(m.url, apiUrl) || !text(m.name, 120)) return undefined;
  if (typeof m.type !== "string" || !/^[a-z]+\/[a-z0-9.+-]+$/.test(m.type)) return undefined;
  if (typeof m.bytes !== "number" || !Number.isInteger(m.bytes) || m.bytes < 0) return undefined;
  return { url: m.url, name: m.name.trim(), type: m.type, bytes: m.bytes };
}

const mediaList = <T>(raw: unknown, parse: (r: unknown) => T | undefined, max: number): T[] =>
  Array.isArray(raw)
    ? raw
        .map(parse)
        .filter((x): x is T => x !== undefined)
        .slice(0, max)
    : [];

/** "PDF, 240 KB": what an attached file is, for people. */
export function attachmentLabel(a: Pick<PostAttachment, "type" | "bytes">): string {
  const kind = a.type === "application/pdf" ? "PDF" : "File";
  const size =
    a.bytes >= 1024 * 1024
      ? `${(a.bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} MB`
      : `${Math.max(1, Math.round(a.bytes / 1024))} KB`;
  return `${kind}, ${size}`;
}

export const POST_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Same rule as the backend: https:// links, or a path on this site. Never javascript:, data: or //host. */
export function isSafePostHref(href: unknown): href is string {
  return (
    typeof href === "string" &&
    href.length <= 500 &&
    /^(https:\/\/[^\s<>"'`\\]+|\/(?![/\\])[^\s<>"'`\\]*)$/.test(href)
  );
}

const text = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.trim() !== "" && v.length <= max;

/**
 * One post from the API, checked field by field. Null when anything is
 * missing or the wrong type, or when it is not live yet at `now`. A bad
 * button link drops only the button; a bad picture or file (wrong host, not
 * https, no alt text) drops only that item. `apiUrl` is the backend the post
 * came from: media must be on its origin (without it, all media is dropped).
 */
export function parseDashboardPost(
  raw: unknown,
  now: Date = new Date(),
  apiUrl: string | undefined = centralConfig()?.apiUrl,
): DashboardPost | null {
  const p = raw as Record<string, unknown> | null;
  if (!p || typeof p !== "object") return null;
  if (typeof p.slug !== "string" || !POST_SLUG.test(p.slug) || p.slug.length > 120) return null;
  if (!text(p.title, 140) || !text(p.summary, 300) || !text(p.tag, 40)) return null;
  if (typeof p.publishedAt !== "string") return null;
  const at = new Date(p.publishedAt);
  if (Number.isNaN(at.getTime()) || at.getTime() > now.getTime()) return null;

  let body: string[] = [];
  if (p.body !== undefined) {
    if (!Array.isArray(p.body) || !p.body.every((b) => typeof b === "string")) return null;
    body = (p.body as string[]).map((b) => b.trim()).filter(Boolean);
  }
  const c = p.cta as { label?: unknown; href?: unknown } | null | undefined;
  const cta = c && text(c.label, 60) && isSafePostHref(c.href) ? { label: c.label, href: c.href } : undefined;
  const cover = parsePicture(p.cover, apiUrl);
  const images = mediaList(p.images, (r) => parsePicture(r, apiUrl), MAX_POST_IMAGES);
  const attachments = mediaList(p.attachments, (r) => parseAttachment(r, apiUrl), MAX_POST_ATTACHMENTS);

  return {
    slug: p.slug,
    title: p.title.trim(),
    summary: p.summary.trim(),
    tag: p.tag.trim(),
    publishedAt: p.publishedAt,
    date: new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(at),
    dateDisplay: new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Africa/Lagos",
    }).format(at),
    body,
    ...(cta ? { cta } : {}),
    ...(cover ? { cover } : {}),
    ...(images.length > 0 ? { images } : {}),
    ...(attachments.length > 0 ? { attachments } : {}),
  };
}

/**
 * Live dashboard posts, newest first. Null when the backend is not configured
 * or cannot be reached: the blog then shows only its built-in posts.
 */
export async function fetchDashboardPosts(
  config: CentralConfig | null = centralConfig(),
  fetchImpl: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<DashboardPost[] | null> {
  if (!config) return null;
  try {
    const res = await fetchImpl(`${config.apiUrl}/api/v1/posts`, {
      headers: { Accept: "application/json", "X-Site-Key": config.siteKey },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: unknown; posts?: unknown };
    if (data.ok !== true || !Array.isArray(data.posts)) return null;
    const out: DashboardPost[] = [];
    for (const raw of data.posts) {
      const p = parseDashboardPost(raw, now, config.apiUrl);
      if (p && !out.some((o) => o.slug === p.slug)) out.push(p);
    }
    return out.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  } catch {
    return null;
  }
}

/**
 * One live dashboard post with its paragraphs. "missing" for an unknown,
 * draft or scheduled post (or a malformed answer); null when the backend is
 * not configured or cannot be reached.
 */
export async function fetchDashboardPost(
  slug: string,
  config: CentralConfig | null = centralConfig(),
  fetchImpl: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<DashboardPost | "missing" | null> {
  if (!POST_SLUG.test(slug) || slug.length > 120) return "missing";
  if (!config) return null;
  try {
    const res = await fetchImpl(`${config.apiUrl}/api/v1/posts/${encodeURIComponent(slug)}`, {
      headers: { Accept: "application/json", "X-Site-Key": config.siteKey },
    });
    if (res.status === 404) return "missing";
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: unknown; post?: unknown };
    if (data.ok !== true) return "missing";
    const p = parseDashboardPost(data.post, now, config.apiUrl);
    return p && p.slug === slug && p.body.length > 0 ? p : "missing";
  } catch {
    return null;
  }
}
