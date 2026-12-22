import type { BlogPost } from "@/data/blog";
import type { DashboardPost, PostPicture } from "@/lib/central";

/**
 * The /blog list: built-in posts (src/data/blog.ts, prebuilt pages at
 * /blog/<slug>/) plus posts published in the dashboard (read in the browser,
 * opened at /blog/read/?p=<slug>, since a static export cannot prebuild a
 * slug it has never seen).
 */
export type FeedItem = {
  slug: string;
  title: string;
  summary: string;
  tag: string;
  /** YYYY-MM-DD (Lagos). */
  date: string;
  dateDisplay: string;
  href: string;
  /** Milliseconds used to order the list. */
  sortAt: number;
  source: "built-in" | "dashboard";
  /** The flyer of a dashboard post, shown whole on its card. */
  cover?: PostPicture;
};

export const dashboardPostHref = (slug: string) => `/blog/read/?p=${encodeURIComponent(slug)}`;

export function builtInFeed(posts: BlogPost[]): FeedItem[] {
  return posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    tag: p.tag,
    date: p.date,
    dateDisplay: p.dateDisplay,
    href: `/blog/${p.slug}`,
    // Built-in posts carry a date only: count them from the start of that Lagos day.
    sortAt: Date.parse(`${p.date}T00:00:00+01:00`),
    source: "built-in",
  }));
}

/**
 * Merges both, newest first. A dashboard post whose slug a built-in post
 * already uses is left out (the built-in one wins). Equal times keep the
 * built-in order, then the dashboard order.
 */
export function mergeFeed(builtIn: FeedItem[], dashboard: DashboardPost[] | null): FeedItem[] {
  const taken = new Set(builtIn.map((p) => p.slug));
  const extra: FeedItem[] = [];
  for (const p of dashboard ?? []) {
    if (taken.has(p.slug)) continue;
    taken.add(p.slug);
    extra.push({
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      tag: p.tag,
      date: p.date,
      dateDisplay: p.dateDisplay,
      href: dashboardPostHref(p.slug),
      sortAt: Date.parse(p.publishedAt),
      source: "dashboard",
      ...(p.cover ? { cover: p.cover } : {}),
    });
  }
  return [...builtIn, ...extra]
    .map((item, i) => ({ item, i }))
    .sort((a, b) => b.item.sortAt - a.item.sortAt || a.i - b.i)
    .map(({ item }) => item);
}

/** True when a built-in post already owns this slug (the read page then sends readers there). */
export const isBuiltInSlug = (posts: BlogPost[], slug: string) => posts.some((p) => p.slug === slug);
