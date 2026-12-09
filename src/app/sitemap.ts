// Rendered once at build time (static export).
export const dynamic = "force-static";

import type { MetadataRoute } from "next";
import { blogPosts } from "@/data/blog";
import { allRoutes } from "@/data/navigation";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = allRoutes.map((route) => ({
    // trailingSlash export: /register/ is the served URL (no redirect hop).
    url: `${siteUrl}${route === "/" ? "/" : `${route}/`}`,
    changeFrequency:
      route === "/" || route === "/speakers" || route === "/partners" || route === "/blog"
        ? "weekly"
        : "monthly",
    priority: route === "/" ? 1 : route === "/register" || route === "/startup-pitch" ? 0.9 : 0.7,
  }));
  const posts: MetadataRoute.Sitemap = blogPosts.map((p) => ({
    url: `${siteUrl}/blog/${p.slug}/`,
    lastModified: p.date,
    changeFrequency: "monthly",
    priority: 0.6,
  }));
  return [...pages, ...posts];
}
