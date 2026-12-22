"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fetchDashboardPosts } from "@/lib/central";
import { mergeFeed, type FeedItem } from "@/lib/blog-feed";
import { PostPictureImg } from "@/components/blog/PostMedia";

/**
 * The /blog list. The built-in posts are in the page's HTML; posts published
 * in the dashboard are added in the browser once they load. If the backend is
 * not set up or cannot be reached, the built-in posts simply stay as they are.
 */
export function BlogFeed({ builtIn }: { builtIn: FeedItem[] }) {
  const [items, setItems] = useState(builtIn);
  useEffect(() => {
    let live = true;
    fetchDashboardPosts().then((posts) => {
      if (live && posts && posts.length > 0) setItems(mergeFeed(builtIn, posts));
    });
    return () => {
      live = false;
    };
  }, [builtIn]);

  return (
    <ol className="space-y-5 lg:col-span-8" data-testid="blog-feed">
      {items.map((p, i) => (
        <li key={p.slug} data-source={p.source}>
          <article className="group relative rounded-3xl border border-line bg-white p-8 transition-colors hover:border-gold-ink">
            {p.cover && <PostPictureImg picture={p.cover} eager={i === 0} className="mb-6 max-h-[32rem]" />}
            <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.16em] text-gold-ink uppercase">
              {p.tag}
              <span aria-hidden="true">·</span>
              <time dateTime={p.date} className="text-muted">
                {p.dateDisplay}
              </time>
            </p>
            <h2 className="mt-3 font-display text-3xl text-navy-950">
              <Link href={p.href} className="after:absolute after:inset-0">
                {p.title}
              </Link>
            </h2>
            <p className="mt-3 text-muted">{p.summary}</p>
            <p className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700">
              Read more
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 transition-transform group-hover:translate-x-0.5"
              />
            </p>
          </article>
        </li>
      ))}
    </ol>
  );
}
