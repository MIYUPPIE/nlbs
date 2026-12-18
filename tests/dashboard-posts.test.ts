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
  fetchDashboardPost,
  fetchDashboardPosts,
  isSafePostHref,
  parseDashboardPost,
  type DashboardPost,
} from "@/lib/central";

const ROOT = join(__dirname, "..");
const FIXTURES = join(ROOT, "../central-backend/contracts/fixtures");
const CONFIG = { apiUrl: "https://api.example", siteKey: "pk_test" };
const NOW = new Date("2026-12-19T09:00:00Z");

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

describe("mergeFeed", () => {
  const builtIn = builtInFeed(blogPosts);
  const dash = (slug: string, publishedAt: string): DashboardPost =>
    parseDashboardPost({ ...good, slug, publishedAt, body: ["x"] }, NOW)!;

  it("without dashboard posts is exactly the built-in list", () => {
    expect(mergeFeed(builtIn, null)).toEqual(builtIn);
    expect(mergeFeed(builtIn, [])).toEqual(builtIn);
    expect(builtIn.map((p) => p.href)).toEqual(blogPosts.map((p) => `/blog/${p.slug}`));
  });

  it("merges newest first, built-in wins a shared slug, dashboard posts open at /blog/read/", () => {
    const merged = mergeFeed(builtIn, [
      dash("fresh-news", "2026-12-18T15:30:00+01:00"),
      dash(blogPosts[0].slug, "2026-12-18T16:00:00+01:00"),
      dash("old-news", "2026-11-01T10:00:00+01:00"),
    ]);
    expect(merged.map((p) => p.slug)).toEqual(["fresh-news", ...blogPosts.map((p) => p.slug), "old-news"]);
    const shared = merged.find((p) => p.slug === blogPosts[0].slug)!;
    expect([shared.source, shared.title]).toEqual(["built-in", blogPosts[0].title]);
    expect(merged[0]).toMatchObject({ source: "dashboard", href: "/blog/read/?p=fresh-news" });
    expect(dashboardPostHref("a-b")).toBe("/blog/read/?p=a-b");
  });

  it("built-in posts from the same day keep their order", () => {
    const sameDay = mergeFeed(builtIn, [dash("later-that-day", "2026-12-09T18:00:00+01:00")]);
    expect(sameDay.map((p) => p.slug)).toEqual(["later-that-day", ...blogPosts.map((p) => p.slug)]);
  });
});

describe("source rules", () => {
  const files = [
    "src/components/blog/BlogFeed.tsx",
    "src/components/blog/DashboardPostView.tsx",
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
