/** NLBS Blog (/blog): posts built from src/data facts, social channels and share links. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { blogPosts, followChannels, shareLinks } from "@/data/blog";
import { contact, event } from "@/data/event";
import { allRoutes, footerNav, primaryNav } from "@/data/navigation";

const ROOT = join(__dirname, "..");

describe("blog posts", () => {
  it("have unique URL-safe slugs and ISO dates, newest first", () => {
    const slugs = blogPosts.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const p of blogPosts) {
      expect(p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(p.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.body.length).toBeGreaterThan(0);
    }
    const dates = blogPosts.map((p) => p.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("state the current facts (date, venue, pitch deadline, discounts)", () => {
    const all = blogPosts.map((p) => [p.title, p.summary, ...p.body].join(" ")).join(" ");
    expect(all).toContain(event.date.display);
    expect(all).toContain(event.venue.name);
    expect(all).toContain("28 February 2027");
    expect(all).toContain("20% off");
    expect(all).toContain("₦200,000"); // VIP early bird
    expect(all).not.toMatch(/[–—]/);
  });

  it("calls to action point at real routes", () => {
    for (const p of blogPosts) if (p.cta) expect(allRoutes as readonly string[]).toContain(p.cta.href);
  });
});

describe("social", () => {
  it("every post can be shared to WhatsApp, LinkedIn, X and Facebook with its encoded URL", () => {
    const links = shareLinks("https://www.nlbs.com.ng/blog/a-post", "NLBS & you");
    expect(links.map((l) => l.label)).toEqual(["WhatsApp", "LinkedIn", "X", "Facebook"]);
    for (const l of links) {
      expect(l.href).toMatch(/^https:\/\//);
      expect(l.href).toContain(encodeURIComponent("https://www.nlbs.com.ng/blog/a-post").slice(0, 10));
    }
    expect(links[2].href).toContain("NLBS%20%26%20you");
  });

  it("follow channels are every profile in contact.socials, then email", () => {
    expect(followChannels()).toEqual([
      ...contact.socials,
      { label: "Email", href: `mailto:${contact.email}` },
    ]);
    for (const s of contact.socials) expect(s.href).toMatch(/^https:\/\//);
  });

  it("the blog is in the header and footer, and its pages show the follow panel and share links", () => {
    expect(primaryNav.some((l) => l.href === "/blog")).toBe(true);
    expect(footerNav.some((l) => l.href === "/blog")).toBe(true);
    expect(readFileSync(join(ROOT, "src/app/blog/page.tsx"), "utf8")).toContain("<FollowNlbs");
    const post = readFileSync(join(ROOT, "src/app/blog/[slug]/page.tsx"), "utf8");
    expect(post).toContain("<FollowNlbs");
    expect(post).toContain("shareLinks(url, p.title)");
  });
});
