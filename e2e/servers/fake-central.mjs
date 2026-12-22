// Stand-in for the central backend during e2e (contract:
// central-backend/contracts/submissions.v1.md). Enforces what matters to the
// browser: CORS preflight, the X-Site-Key public key and the Origin allowlist.
// Stores the last body per form so tests can assert exactly what was sent:
//   GET /__last/<form>  -> last JSON body for that form (404 if none)
//   GET /__last/<form>?email=<e> -> last body for that form from that email,
//     so parallel tests posting the same form never read each other's body
//   POST /__reset       -> forget everything
//   GET /__health       -> 200 (Playwright readiness)
import { createServer } from "node:http";
import { crc32, deflateSync } from "node:zlib";

const PORT = Number(process.env.FAKE_CENTRAL_PORT ?? 3299);
const KEY = process.env.FAKE_CENTRAL_KEY ?? "pk_e2e_nlbs";
const ORIGINS = (process.env.FAKE_CENTRAL_ORIGINS ?? "http://localhost:3200").split(",");
const last = new Map();
// Mirrors central-backend config central.nlbs_registration.tiers (price in kobo).
const CLASS_KOBO = {
  vip: 25_000_000,
  executive: 20_000_000,
  business: 15_000_000,
  standard: 10_000_000,
  basic: 2_000_000,
};
// Mirrors src/data/universities.ts (tests/universities.test.ts pins the same list).
const UNIVERSITY_SLUGS = [
  "unilag",
  "ui",
  "covenant",
  "oau",
  "abu",
  "unn",
  "unilorin",
  "futa",
  "uniben",
  "uniport",
  "lasu",
  "pau",
  "babcock",
  "unijos",
  "futminna",
  "buk",
  "landmark",
  "unical",
  "funaab",
  "nile",
  "baze",
];
// A real, decodable PNG of one colour (the blog e2e checks it loads at its size).
function png(width, height, [r, g, b]) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([
    Buffer.from([0]),
    Buffer.from(Array.from({ length: width }, () => [r, g, b]).flat()),
  ]);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
// Blog media served like central-backend's /blog-media/{path} (contracts/posts.v1.md).
const MEDIA_BASE = `http://localhost:${PORT}/blog-media/posts`;
const MEDIA = {
  "01JFE2EFLYER00000000000001.png": ["image/png", png(540, 675, [11, 37, 69])],
  "01JFE2EHALL000000000000002.png": ["image/png", png(600, 338, [212, 175, 55])],
  "01JFE2ESTAGE00000000000003.png": ["image/png", png(600, 338, [80, 80, 80])],
  "01JFE2EGUIDE00000000000004.pdf": [
    "application/pdf",
    Buffer.from("%PDF-1.4\n% e2e guide\n".padEnd(245760, "0")),
  ],
};
const DASHBOARD_POSTS = [
  {
    slug: "nlbs-2027-flyer",
    title: "The NLBS 2027 flyer is out",
    summary: "Written in the dashboard with a flyer, two pictures and a PDF.",
    tag: "Announcement",
    publishedAt: "2026-12-14T09:00:00+01:00",
    body: ["Share the flyer with your network."],
    cta: null,
    cover: {
      url: `${MEDIA_BASE}/01JFE2EFLYER00000000000001.png`,
      alt: "NLBS 2027 flyer: Monday 15 March 2027, Eko Convention Centre, Lagos",
      width: 540,
      height: 675,
    },
    images: [
      {
        url: `${MEDIA_BASE}/01JFE2EHALL000000000000002.png`,
        alt: "The hall before doors open",
        width: 600,
        height: 338,
      },
      { url: `${MEDIA_BASE}/01JFE2ESTAGE00000000000003.png`, alt: "The main stage", width: 600, height: 338 },
      // Not on the API's host: the site must drop it.
      { url: "https://evil.example/blog-media/posts/x.png", alt: "Should never show", width: 10, height: 10 },
    ],
    attachments: [
      {
        url: `${MEDIA_BASE}/01JFE2EGUIDE00000000000004.pdf`,
        name: "NLBS 2027 programme",
        type: "application/pdf",
        bytes: 245760,
      },
    ],
  },
  {
    slug: "talent-fund-portal-reopens",
    title: "Talent Fund portal reopens for fresh applicants",
    summary: "Written in the dashboard: the portal opens again in January.",
    tag: "Talent Fund",
    publishedAt: "2026-12-15T10:00:00+01:00",
    body: [
      "The Talent Fund portal opens again for fresh applicants.",
      "<b>Typed tags stay as text</b> and are never turned into HTML.",
    ],
    cta: { label: "Read about the Talent Fund", href: "/talentnigeria20" },
  },
  {
    slug: "startup-pitch-arena-applications-open",
    title: "Dashboard copy of a built-in post",
    summary: "The built-in post with this slug must win.",
    tag: "Pitch Arena",
    publishedAt: "2026-12-16T10:00:00+01:00",
    body: ["Should never show."],
    cta: null,
  },
  {
    slug: "broken-item",
    title: 5,
    summary: "",
    tag: "Announcement",
    publishedAt: "2026-12-14T10:00:00+01:00",
  },
];
function remember(body) {
  last.set(body.form, body);
  if (typeof body.email === "string") last.set(`${body.form}|${body.email.trim().toLowerCase()}`, body);
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const chunk = () => Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * 32)]).join("");

function send(res, status, body, origin) {
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  if (origin && ORIGINS.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
}

createServer((req, res) => {
  const origin = req.headers.origin;
  const url = new URL(req.url, "http://x");

  if (req.method === "GET" && url.pathname === "/__health") return send(res, 200, { ok: true });
  if (req.method === "GET" && url.pathname.startsWith("/__last/")) {
    const form = url.pathname.slice("/__last/".length);
    const email = url.searchParams.get("email");
    const body = last.get(email ? `${form}|${email.toLowerCase()}` : form);
    return body ? send(res, 200, body) : send(res, 404, { ok: false });
  }
  if (req.method === "POST" && url.pathname === "/__reset") {
    last.clear();
    return send(res, 200, { ok: true });
  }
  // Talent Fund university numbers (GET, aggregates only). Fixed values the e2e
  // asserts: UNILAG confirmed with 7 applications, OAU received with 3, the rest invited.
  if (url.pathname === "/api/v1/talent/universities") {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : "",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Accept, X-Site-Key",
        "Access-Control-Max-Age": "600",
      });
      return res.end();
    }
    if (req.headers["x-site-key"] !== KEY)
      return send(res, 401, { ok: false, error: "Missing or invalid site key." }, origin);
    if (!ORIGINS.includes(origin))
      return send(res, 403, { ok: false, error: "This origin is not allowed for this site." }, origin);
    const fixed = { unilag: ["confirmed", 7], oau: ["received", 3] };
    return send(
      res,
      200,
      {
        ok: true,
        updatedAt: new Date().toISOString(),
        universities: UNIVERSITY_SLUGS.map((slug) => ({
          slug,
          status: fixed[slug]?.[0] ?? "invited",
          applications: fixed[slug]?.[1] ?? 0,
        })),
      },
      origin,
    );
  }
  // Delegate classes (GET, counts only): every open class has seats; Basic is never sold online.
  if (url.pathname === "/api/v1/nlbs/classes") {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : "",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Accept, X-Site-Key",
      });
      return res.end();
    }
    if (req.headers["x-site-key"] !== KEY)
      return send(res, 401, { ok: false, error: "Missing or invalid site key." }, origin);
    if (!ORIGINS.includes(origin))
      return send(res, 403, { ok: false, error: "This origin is not allowed for this site." }, origin);
    return send(
      res,
      200,
      {
        ok: true,
        classes: Object.entries(CLASS_KOBO).map(([key]) => ({ key, left: 10, open: key !== "basic" })),
      },
      origin,
    );
  }
  // Blog posts published in the dashboard (central-backend contracts/posts.v1.md).
  // One post with a flyer, pictures and a PDF, one good text-only post, one
  // reusing a built-in slug (the site must keep its own), one malformed item
  // (the site must drop it). Any other slug is a 404, as a
  // draft or scheduled post is.
  if (url.pathname === "/api/v1/posts" || url.pathname.startsWith("/api/v1/posts/")) {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : "",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Accept, X-Site-Key",
      });
      return res.end();
    }
    if (req.headers["x-site-key"] !== KEY)
      return send(res, 401, { ok: false, error: "Missing or invalid site key." }, origin);
    if (!ORIGINS.includes(origin))
      return send(res, 403, { ok: false, error: "This origin is not allowed for this site." }, origin);
    if (url.pathname === "/api/v1/posts") {
      return send(
        res,
        200,
        {
          ok: true,
          posts: DASHBOARD_POSTS.map((p) => ({
            slug: p.slug,
            title: p.title,
            summary: p.summary,
            tag: p.tag,
            publishedAt: p.publishedAt,
            cover: p.cover ?? null,
          })),
        },
        origin,
      );
    }
    const slug = decodeURIComponent(url.pathname.slice("/api/v1/posts/".length));
    const post = DASHBOARD_POSTS.find((p) => p.slug === slug && typeof p.title === "string");
    return post
      ? send(res, 200, { ok: true, post }, origin)
      : send(res, 404, { ok: false, error: "Post not found." }, origin);
  }
  if (req.method === "GET" && url.pathname.startsWith("/blog-media/posts/")) {
    const file = MEDIA[url.pathname.slice("/blog-media/posts/".length)];
    if (!file) return send(res, 404, { ok: false });
    res.writeHead(200, {
      "Content-Type": file[0],
      "Content-Length": file[1].length,
      "X-Content-Type-Options": "nosniff",
      ...(file[0] === "application/pdf"
        ? { "Content-Disposition": 'attachment; filename="NLBS 2027 programme.pdf"' }
        : {}),
    });
    return res.end(file[1]);
  }
  if (url.pathname !== "/api/v1/submissions")
    return send(res, 404, { ok: false, error: "Not found." }, origin);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : "",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept, X-Site-Key",
      "Access-Control-Max-Age": "600",
    });
    return res.end();
  }

  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (req.headers["x-site-key"] !== KEY)
      return send(res, 401, { ok: false, error: "Missing or invalid site key." }, origin);
    if (!ORIGINS.includes(origin))
      return send(res, 403, { ok: false, error: "This origin is not allowed for this site." }, origin);
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return send(res, 400, { ok: false, error: "Invalid JSON." }, origin);
    }
    if (typeof body.website === "string" && body.website !== "")
      return send(res, 201, { ok: true, reference: `N2-${chunk()}-${chunk()}` }, origin);
    if (
      !["registration", "enquiry", "talent", "sponsor", "university", "privacy", "pitch"].includes(body.form)
    )
      return send(res, 404, { ok: false, error: "Unknown form." }, origin);
    remember(body);
    const reference = `N2-${chunk()}-${chunk()}`;
    if (body.form === "registration" && CLASS_KOBO[body.tier]) {
      return send(
        res,
        201,
        {
          ok: true,
          reference,
          payment: {
            url: `https://checkout.paystack.com/${reference.toLowerCase()}-p1`,
            amount: CLASS_KOBO[body.tier],
            currency: "NGN",
          },
          payUrl: `http://localhost:3299/pay/${"P".repeat(32)}`,
        },
        origin,
      );
    }
    send(res, 201, { ok: true, reference }, origin);
  });
}).listen(PORT, () => console.log(`fake central on :${PORT}`));
