/**
 * Blog posts published from the dashboard (central-backend contracts/posts.v1.md):
 * fetch, field-by-field checks, and the merge with the built-in posts.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { blogPosts } from "@/data/blog";
import { builtInFeed, dashboardPostHref, mergeFeed } from "@/lib/blog-feed";
import {
  attachmentLabel,
  fetchDashboardPost,
  fetchDashboardPosts,
  isSafeMediaUrl,
  isSafePostHref,
  parseDashboardPost,
  type DashboardPost,
} from "@/lib/central";

const ROOT = join(__dirname, "..");
const FIXTURES = join(ROOT, "../central-backend/contracts/fixtures");
const CONFIG = { apiUrl: "https://api.example", siteKey: "pk_test" };
const NOW = new Date("2026-12-19T09:00:00Z");
/** The fixtures' media links are on the production API host. */
const FIXTURE_API = { apiUrl: "https://api.nlbs.com.ng", siteKey: "pk_test" };

const json = (body: unknown, status = 200) =>
  Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }),
  );

const good = {
  slug: "talent-fund-portal-reopens",
  title: "Talent Fund portal reopens",
  summary: "Fresh applicants can apply.",
  tag: "Talent Fund",
  publishedAt: "2026-12-18T15:30:00+01:00",
};

describe("parseDashboardPost", () => {
  it("keeps a well-formed post and dates it in Lagos time", () => {
    expect(parseDashboardPost(good, NOW)).toEqual({
      ...good,
      date: "2026-12-18",
      dateDisplay: "18 December 2026",
      body: [],
    });
    // 00:30 Lagos on the 19th is still the 18th in UTC: the Lagos date wins.
    expect(parseDashboardPost({ ...good, publishedAt: "2026-12-19T00:30:00+01:00" }, NOW)?.date).toBe(
      "2026-12-19",
    );
  });

  it.each([
    ["not an object", null],
    ["a string", "post"],
    ["no slug", { ...good, slug: undefined }],
    ["a slug with capitals", { ...good, slug: "Bad-Slug" }],
    ["a slug with a path", { ...good, slug: "../admin" }],
    ["a number title", { ...good, title: 7 }],
    ["an empty title", { ...good, title: "  " }],
    ["a title over 140", { ...good, title: "a".repeat(141) }],
    ["a summary over 300", { ...good, summary: "a".repeat(301) }],
    ["no tag", { ...good, tag: "" }],
    ["no date", { ...good, publishedAt: undefined }],
    ["a bad date", { ...good, publishedAt: "soon" }],
    ["a future date (scheduled)", { ...good, publishedAt: "2026-12-20T07:00:00+01:00" }],
    ["a body that is not a list", { ...good, body: "<p>hi</p>" }],
    ["a body with a non-string", { ...good, body: ["ok", { html: "<b>" }] }],
  ])("rejects %s", (_, raw) => {
    expect(parseDashboardPost(raw, NOW)).toBeNull();
  });

  it("drops an unsafe button but keeps the post", () => {
    for (const href of [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      " javascript:alert(1)",
      "data:text/html,<script>",
      "//evil.example",
      "/\\evil.example",
      "http://plain.example",
      "register",
      'https://x.example/"onmouseover',
      42,
    ]) {
      const p = parseDashboardPost({ ...good, cta: { label: "Go", href } }, NOW);
      expect(p, String(href)).not.toBeNull();
      expect(p?.cta, String(href)).toBeUndefined();
    }
    expect(parseDashboardPost({ ...good, cta: { label: "", href: "/register" } }, NOW)?.cta).toBeUndefined();
    expect(parseDashboardPost({ ...good, cta: { label: "Register", href: "/register" } }, NOW)?.cta).toEqual({
      label: "Register",
      href: "/register",
    });
  });

  it("allows only https links and site paths", () => {
    for (const ok of ["/register", "/", "/blog/read/?p=a", "https://wa.me/2349091599876"])
      expect(isSafePostHref(ok), ok).toBe(true);
    for (const bad of ["javascript:x", "mailto:a@b.c", "http://a.example", "//a.example", "", null])
      expect(isSafePostHref(bad), String(bad)).toBe(false);
  });

  it("keeps paragraphs as plain strings (rendered as text, never HTML)", () => {
    const p = parseDashboardPost({ ...good, body: ["<script>x</script>", "  ", "Two."] }, NOW);
    expect(p?.body).toEqual(["<script>x</script>", "Two."]);
  });
});

describe("fetchDashboardPosts", () => {
  it("is null without config, on network errors, error statuses and bad shapes", async () => {
    expect(await fetchDashboardPosts(null)).toBeNull();
    expect(await fetchDashboardPosts(CONFIG, () => Promise.reject(new Error("offline")))).toBeNull();
    expect(await fetchDashboardPosts(CONFIG, () => json({ ok: false }, 503))).toBeNull();
    expect(await fetchDashboardPosts(CONFIG, () => json({ ok: true, posts: "no" }))).toBeNull();
    expect(
      await fetchDashboardPosts(CONFIG, () => Promise.resolve(new Response("<html>", { status: 200 }))),
    ).toBeNull();
  });

  it("sends the public key, drops bad and duplicate items, and sorts newest first", async () => {
    const fetchImpl = vi.fn(() =>
      json({
        ok: true,
        posts: [
          { ...good, slug: "older", publishedAt: "2026-12-10T10:00:00+01:00" },
          { ...good, slug: "newer" },
          { ...good, slug: "newer", title: "Duplicate" },
          { ...good, slug: "broken", title: null },
          { ...good, slug: "tomorrow", publishedAt: "2026-12-20T07:00:00+01:00" },
        ],
      }),
    );
    const posts = await fetchDashboardPosts(CONFIG, fetchImpl as unknown as typeof fetch, NOW);
    expect(posts?.map((p) => p.slug)).toEqual(["newer", "older"]);
    expect(posts?.[0].title).toBe(good.title);
    expect(fetchImpl).toHaveBeenCalledWith("https://api.example/api/v1/posts", {
      headers: { Accept: "application/json", "X-Site-Key": "pk_test" },
    });
  });

  it.skipIf(!existsSync(FIXTURES))("reads the backend's contract fixture", async () => {
    const list = JSON.parse(readFileSync(join(FIXTURES, "nlbs-posts.json"), "utf8"));
    const posts = await fetchDashboardPosts(CONFIG, () => json(list), NOW);
    expect(posts?.map((p) => p.slug)).toEqual(list.posts.map((p: { slug: string }) => p.slug));
    expect(posts?.map((p) => p.dateDisplay)).toEqual(["19 December 2026", "18 December 2026"]);
    // Media links are on the production API host: a client set up for another host drops them all.
    expect(posts?.some((p) => p.cover)).toBe(false);
    const prod = await fetchDashboardPosts(FIXTURE_API, () => json(list), NOW);
    expect(prod?.map((p) => p.cover ?? null)).toEqual(list.posts.map((p: { cover: unknown }) => p.cover));
  });
});

describe("fetchDashboardPost", () => {
  it.skipIf(!existsSync(FIXTURES))("reads one post from the contract fixture", async () => {
    const one = JSON.parse(readFileSync(join(FIXTURES, "nlbs-post.json"), "utf8"));
    const fetchImpl = vi.fn(() => json(one));
    const p = await fetchDashboardPost(one.post.slug, CONFIG, fetchImpl as unknown as typeof fetch, NOW);
    expect(p).not.toBe("missing");
    expect((p as DashboardPost).body).toEqual(one.post.body);
    expect((p as DashboardPost).cta).toEqual(one.post.cta);
    const prod = (await fetchDashboardPost(
      one.post.slug,
      FIXTURE_API,
      () => json(one),
      NOW,
    )) as DashboardPost;
    expect([prod.cover, prod.images, prod.attachments]).toEqual([
      one.post.cover,
      one.post.images,
      one.post.attachments,
    ]);
    expect(fetchImpl).toHaveBeenCalledWith(`https://api.example/api/v1/posts/${one.post.slug}`, {
      headers: { Accept: "application/json", "X-Site-Key": "pk_test" },
    });
  });

  it("is missing for 404s, bad slugs, other slugs and empty bodies; null when unreachable", async () => {
    const never = vi.fn();
    expect(await fetchDashboardPost("../secret", CONFIG, never as unknown as typeof fetch)).toBe("missing");
    expect(await fetchDashboardPost("", CONFIG, never as unknown as typeof fetch)).toBe("missing");
    expect(never).not.toHaveBeenCalled();
    expect(
      await fetchDashboardPost("a-post", CONFIG, () => json({ ok: false, error: "Post not found." }, 404)),
    ).toBe("missing");
    expect(
      await fetchDashboardPost(
        "a-post",
        CONFIG,
        () => json({ ok: true, post: { ...good, body: ["x"] } }),
        NOW,
      ),
    ).toBe("missing"); // the answer is for another slug
    expect(
      await fetchDashboardPost(
        "talent-fund-portal-reopens",
        CONFIG,
        () => json({ ok: true, post: good }),
        NOW,
      ),
    ).toBe("missing"); // no paragraphs
    expect(await fetchDashboardPost("a-post", null)).toBeNull();
    expect(await fetchDashboardPost("a-post", CONFIG, () => Promise.reject(new Error("offline")))).toBeNull();
    expect(await fetchDashboardPost("a-post", CONFIG, () => json({}, 500))).toBeNull();
  });
});

describe("post media", () => {
  const API = "https://api.example";
  const pic = (n: number) => ({
    url: `${API}/blog-media/posts/01JF${String(n).padStart(22, "0")}.png`,
    alt: `Picture ${n}`,
    width: 1080,
    height: 1350,
  });
  const pdf = {
    url: `${API}/blog-media/posts/01JFDOC000000000000000000C.pdf`,
    name: "Programme",
    type: "application/pdf",
    bytes: 245760,
  };
  const parse = (extra: Record<string, unknown>, apiUrl: string | undefined = API) =>
    parseDashboardPost({ ...good, ...extra }, NOW, apiUrl);

  it("keeps a cover, pictures and files on the API's own host", () => {
    const p = parse({
      cover: pic(1),
      images: [pic(2), { ...pic(3), width: null, height: null }],
      attachments: [pdf],
    });
    expect(p?.cover).toEqual(pic(1));
    expect(p?.images).toEqual([pic(2), { url: pic(3).url, alt: "Picture 3" }]);
    expect(p?.attachments).toEqual([pdf]);
  });

  it("a post without media has no media fields at all (looks as before)", () => {
    expect(parse({ cover: null, images: [], attachments: [] })).toEqual(parseDashboardPost(good, NOW, API));
    expect(Object.keys(parse({ cover: null, images: [], attachments: [] })!)).not.toContain("cover");
  });

  it.each([
    ["http on a https API", { ...pic(1), url: pic(1).url.replace("https:", "http:") }],
    ["another host", { ...pic(1), url: "https://evil.example/blog-media/posts/x.png" }],
    ["a look-alike host", { ...pic(1), url: "https://api.example.evil.example/blog-media/posts/x.png" }],
    ["credentials in the URL", { ...pic(1), url: "https://user:pw@api.example/blog-media/posts/x.png" }],
    ["another path", { ...pic(1), url: `${API}/api/v1/posts` }],
    ["a relative URL", { ...pic(1), url: "/blog-media/posts/x.png" }],
    ["javascript:", { ...pic(1), url: "javascript:alert(1)" }],
    ["data:", { ...pic(1), url: "data:image/png;base64,AAAA" }],
    ["no alt text", { ...pic(1), alt: " " }],
    ["alt over 250", { ...pic(1), alt: "a".repeat(251) }],
    ["a non-object", "https://api.example/blog-media/posts/x.png"],
  ])("drops a picture with %s, keeps the post", (_, bad) => {
    const p = parse({ cover: bad, images: [bad, pic(2)] });
    expect(p).not.toBeNull();
    expect(p?.cover).toBeUndefined();
    expect(p?.images).toEqual([pic(2)]);
  });

  it("drops bad files and bad sizes, and caps the lists", () => {
    const p = parse({
      attachments: [
        { ...pdf, url: "https://evil.example/blog-media/x.pdf" },
        { ...pdf, name: "" },
        { ...pdf, bytes: -1 },
        { ...pdf, bytes: "12" },
        { ...pdf, type: "<script>" },
        pdf,
      ],
      images: [
        { ...pic(1), width: -5, height: 10 },
        { ...pic(2), width: 1.5, height: 2 },
      ],
    });
    expect(p?.attachments).toEqual([pdf]);
    expect(p?.images).toEqual([
      { url: pic(1).url, alt: "Picture 1" },
      { url: pic(2).url, alt: "Picture 2" },
    ]);
    const many = parse({
      images: Array.from({ length: 12 }, (_, i) => pic(i + 1)),
      attachments: Array.from({ length: 9 }, () => pdf),
      cover: pic(99),
    });
    expect([many?.images?.length, many?.attachments?.length]).toEqual([8, 5]);
    expect(parse({ images: "nope", attachments: { a: 1 } })?.images).toBeUndefined();
  });

  it("without a known API, all media is dropped", () => {
    const raw = { ...good, cover: pic(1), images: [pic(2)], attachments: [pdf] };
    // No third argument: the build's NEXT_PUBLIC_CENTRAL_API_URL, unset in unit tests.
    for (const p of [parseDashboardPost(raw, NOW, ""), parseDashboardPost(raw, NOW)])
      expect([p?.cover, p?.images, p?.attachments]).toEqual([undefined, undefined, undefined]);
  });

  it("allows plain http only for a localhost API (e2e)", () => {
    const local = "http://localhost:3299";
    expect(isSafeMediaUrl(`${local}/blog-media/posts/a.png`, local)).toBe(true);
    expect(isSafeMediaUrl(`http://localhost:4000/blog-media/posts/a.png`, local)).toBe(false);
    expect(isSafeMediaUrl(`http://api.example/blog-media/posts/a.png`, "http://api.example")).toBe(false);
  });

  it("labels downloads with type and size", () => {
    expect(attachmentLabel(pdf)).toBe("PDF, 240 KB");
    expect(attachmentLabel({ type: "application/pdf", bytes: 1_572_864 })).toBe("PDF, 1.5 MB");
    expect(attachmentLabel({ type: "application/pdf", bytes: 10_485_760 })).toBe("PDF, 10 MB");
    expect(attachmentLabel({ type: "application/zip", bytes: 10 })).toBe("File, 1 KB");
  });

  it("the list card gets the cover", () => {
    const p = parse({ cover: pic(1), body: ["x"] })!;
    const [item] = mergeFeed([], [p]);
    expect(item.cover).toEqual(pic(1));
    expect(mergeFeed([], [parse({ body: ["x"] })!])[0]).not.toHaveProperty("cover");
  });
});

describe("mergeFeed", () => {
  const builtIn = builtInFeed(blogPosts);
  const dash = (slug: string, publishedAt: string): DashboardPost =>
    // Parsed an hour after it went live, so the post counts as published whatever its date.
    parseDashboardPost(
      { ...good, slug, publishedAt, body: ["x"] },
      new Date(Date.parse(publishedAt) + 3_600_000),
    )!;

  it("without dashboard posts is exactly the built-in list", () => {
    expect(mergeFeed(builtIn, null)).toEqual(builtIn);
    expect(mergeFeed(builtIn, [])).toEqual(builtIn);
    expect(builtIn.map((p) => p.href)).toEqual(blogPosts.map((p) => `/blog/${p.slug}`));
  });

  it("merges newest first, built-in wins a shared slug, dashboard posts open at /blog/read/", () => {
    // Relative to the newest built-in post, so adding a built-in post never breaks this test.
    const nextDay = new Date(Date.parse(`${blogPosts[0].date}T12:00:00Z`) + 86_400_000)
      .toISOString()
      .slice(0, 10);
    const merged = mergeFeed(builtIn, [
      dash("fresh-news", `${nextDay}T15:30:00+01:00`),
      dash(blogPosts[0].slug, `${nextDay}T16:00:00+01:00`),
      dash("old-news", "2026-11-01T10:00:00+01:00"),
    ]);
    expect(merged.map((p) => p.slug)).toEqual(["fresh-news", ...blogPosts.map((p) => p.slug), "old-news"]);
    const shared = merged.find((p) => p.slug === blogPosts[0].slug)!;
    expect([shared.source, shared.title]).toEqual(["built-in", blogPosts[0].title]);
    expect(merged[0]).toMatchObject({ source: "dashboard", href: "/blog/read/?p=fresh-news" });
    expect(dashboardPostHref("a-b")).toBe("/blog/read/?p=a-b");
  });

  it("built-in posts from the same day keep their order", () => {
    const sameDay = mergeFeed(builtIn, [dash("later-that-day", `${blogPosts[0].date}T18:00:00+01:00`)]);
    expect(sameDay.map((p) => p.slug)).toEqual(["later-that-day", ...blogPosts.map((p) => p.slug)]);
  });
});

describe("source rules", () => {
  const files = [
    "src/components/blog/BlogFeed.tsx",
    "src/components/blog/DashboardPostView.tsx",
    "src/components/blog/PostMedia.tsx",
    "src/app/blog/read/page.tsx",
    "src/lib/blog-feed.ts",
  ].map((f) => readFileSync(join(ROOT, f), "utf8"));

  it("render dashboard text as text, with no em dashes", () => {
    for (const src of files) {
      expect(src).not.toContain("dangerouslySetInnerHTML");
      expect(src).not.toMatch(/[–—]/);
    }
  });
});
