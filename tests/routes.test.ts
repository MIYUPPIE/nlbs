import { existsSync } from "node:fs";
import { join } from "node:path";
import { blogPosts } from "@/data/blog";
import { describe, expect, it } from "vitest";
import { allRoutes, footerNav, legalNav, mobileNav, primaryNav } from "@/data/navigation";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { siteUrl } from "@/lib/site";

const APP = join(__dirname, "..", "src", "app");
const pageFile = (route: string) => join(APP, route === "/" ? "" : route, "page.tsx");

describe("routes", () => {
  it("every brief page exists", () => {
    expect([...allRoutes]).toEqual([
      "/",
      "/about",
      "/programme",
      "/speakers",
      "/investment",
      "/talent",
      "/technology",
      "/startup-pitch",
      "/eligibility",
      "/blog",
      "/exhibition",
      "/partners",
      "/register",
      "/contact",
      "/faq",
      "/talentnigeria20",
      "/privacy",
      "/privacy/request",
      "/cookies",
      "/terms",
      "/credits",
    ]);
    for (const r of allRoutes) expect(existsSync(pageFile(r)), r).toBe(true);
  });

  it("every nav link points at a real page", () => {
    for (const l of [...primaryNav, ...mobileNav, ...footerNav, ...legalNav]) {
      expect(existsSync(pageFile(l.href)), l.href).toBe(true);
    }
  });

  it("desktop nav matches the brief order", () => {
    expect(primaryNav.map((l) => l.label)).toEqual([
      "About",
      "Programme",
      "Speakers",
      "Investment",
      "Talent",
      "Technology",
      "Partners",
      "Pitch Arena",
      "Blog",
      "FAQ",
    ]);
  });

  it("FAQ is reachable from the header at every width, exactly once in the drawer", () => {
    expect(primaryNav.filter((l) => l.href === "/faq")).toHaveLength(1);
    expect(mobileNav.filter((l) => l.href === "/faq")).toHaveLength(1);
  });
});

describe("sitemap and robots", () => {
  it("sitemap lists every route once, with absolute URLs", () => {
    const urls = sitemap().map((e) => e.url);
    // Every route, plus one URL per blog post.
    expect(urls).toHaveLength(allRoutes.length + blogPosts.length);
    for (const p of blogPosts) expect(urls).toContain(`${siteUrl}/blog/${p.slug}/`);
    expect(new Set(urls).size).toBe(urls.length);
    for (const u of urls) {
      expect(u.startsWith(siteUrl)).toBe(true);
      expect(u.endsWith("/"), u).toBe(true); // matches the trailingSlash export
    }
  });

  it("robots allows the whole site and points at the sitemap", () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rules.allow).toBe("/");
    expect(rules.disallow).toBeUndefined();
    expect(r.sitemap).toBe(`${siteUrl}/sitemap.xml`);
  });
});
