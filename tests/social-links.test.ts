/**
 * Convener, 18 Dec 2026: "Make all our social media icons visible on the home
 * page and every strategic place on the website." The icon row lives in the
 * header (wide screens), the mobile menu, the footer (every page), the blog's
 * Follow NLBS panel, and a Follow band on the key pages listed here.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contact } from "@/data/event";
import { SOCIAL_PATHS, socialChannels } from "@/components/ui/SocialLinks";

const ROOT = join(__dirname, "..");
const src = (p: string) => readFileSync(join(ROOT, "src", p), "utf8");

export const STRATEGIC_PAGES = [
  "app/page.tsx",
  "app/talent/page.tsx",
  "app/talentnigeria20/page.tsx",
  "app/startup-pitch/page.tsx",
  "app/register/page.tsx",
  "app/contact/page.tsx",
];

describe("social icons", () => {
  it("every channel is a profile from event.ts, then email, each with a label", () => {
    const channels = socialChannels();
    expect(channels.map((c) => c.href)).toEqual([
      ...contact.socials.map((s) => s.href),
      `mailto:${contact.email}`,
    ]);
    for (const c of channels) expect(c.label.length).toBeGreaterThan(2);
  });

  it("has an icon for every network a profile can name", () => {
    for (const s of contact.socials) expect(SOCIAL_PATHS[s.network]).toMatch(/^M/);
  });

  it("shows the Follow band on the home page and every strategic page", () => {
    for (const p of STRATEGIC_PAGES) {
      expect(src(p), p).toContain("<FollowStrip");
    }
  });

  it("shows the icons in the header, mobile menu, footer and the blog panel", () => {
    expect(src("components/layout/Header.tsx")).toContain('testId="header-social"');
    expect(src("components/layout/Header.tsx")).toContain('testId="menu-social"');
    expect(src("components/layout/Footer.tsx")).toContain('testId="footer-social"');
    expect(src("components/blog/FollowNlbs.tsx")).toContain("<SocialLinks");
  });
});
