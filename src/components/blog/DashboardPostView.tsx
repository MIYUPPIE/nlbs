"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { shareLinks } from "@/data/blog";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { GoldButton } from "@/components/ui/GoldButton";
import { fetchDashboardPost, type DashboardPost } from "@/lib/central";
import { dashboardPostHref } from "@/lib/blog-feed";
import { PostAttachments, PostCover, PostGallery } from "@/components/blog/PostMedia";

export type ReadState = { kind: "loading" } | { kind: "missing" } | { kind: "ready"; post: DashboardPost };

const backLink = (
  <Link
    href="/blog"
    className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700 hover:underline"
  >
    <ArrowLeft aria-hidden="true" className="size-3.5" />
    All posts
  </Link>
);

/** The post page layout, the same as /blog/<slug>/ for built-in posts. */
export function ReadPostLayout({
  state,
  aside,
  siteUrl,
}: {
  state: ReadState;
  aside: React.ReactNode;
  siteUrl: string;
}) {
  const post = state.kind === "ready" ? state.post : null;
  const url = post ? `${siteUrl}${dashboardPostHref(post.slug)}` : "";
  return (
    <>
      <PageHero
        eyebrow={post ? `NLBS Blog · ${post.tag}` : "NLBS Blog"}
        title={post ? post.title : state.kind === "missing" ? "Post not found" : "Loading post"}
        lead={post?.summary}
      />
      <section aria-label="Post" className="surface-light bg-ivory py-16 sm:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <article
              className="rounded-3xl border border-line bg-white p-8 sm:p-12 lg:col-span-8"
              data-post-state={state.kind}
              aria-busy={state.kind === "loading"}
            >
              {state.kind === "loading" && <p className="text-muted">Loading the post.</p>}
              {state.kind === "missing" && (
                <>
                  <p className="text-lg text-ink">
                    We could not find this post. It may have been taken down, or the link is incomplete.
                  </p>
                  {backLink}
                </>
              )}
              {post && (
                <>
                  {post.cover && <PostCover picture={post.cover} />}
                  <p className="text-sm text-muted">
                    Published <time dateTime={post.date}>{post.dateDisplay}</time>
                  </p>
                  <div className="mt-6 space-y-5 text-lg leading-relaxed text-ink">
                    {post.body.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                  {post.images && <PostGallery images={post.images} />}
                  {post.attachments && <PostAttachments files={post.attachments} />}
                  {post.cta && (
                    <GoldButton href={post.cta.href} size="lg" className="mt-10">
                      {post.cta.label}
                    </GoldButton>
                  )}
                  <div className="mt-10 border-t border-line pt-6">
                    <h2 className="text-xs font-semibold tracking-[0.2em] text-gold-ink uppercase">
                      Share this post
                    </h2>
                    <ul className="mt-4 flex flex-wrap gap-2" data-testid="share-links">
                      {shareLinks(url, post.title).map((s) => (
                        <li key={s.label}>
                          <a
                            href={s.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex rounded-full border border-line px-4 py-2 text-sm font-medium text-navy-950 transition-colors hover:border-gold-ink"
                          >
                            {s.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {backLink}
                </>
              )}
            </article>
            <aside className="lg:col-span-4">{aside}</aside>
          </div>
        </Container>
      </section>
    </>
  );
}

/**
 * /blog/read/?p=<slug>: a post published in the dashboard, loaded in the
 * browser. A slug that belongs to a built-in post goes to that post's own
 * page. Unknown, unpublished, or unreachable: a plain "not found".
 */
export function DashboardPostView({
  aside,
  siteUrl,
  builtInSlugs,
}: {
  aside: React.ReactNode;
  siteUrl: string;
  builtInSlugs: string[];
}) {
  const slug = useSearchParams().get("p") ?? "";
  const router = useRouter();
  const builtIn = builtInSlugs.includes(slug);
  const [loaded, setLoaded] = useState<{ slug: string; state: ReadState } | null>(null);

  useEffect(() => {
    if (builtIn) {
      router.replace(`/blog/${slug}/`);
      return;
    }
    let live = true;
    fetchDashboardPost(slug).then((r) => {
      if (!live) return;
      setLoaded({
        slug,
        state: r === null || r === "missing" ? { kind: "missing" } : { kind: "ready", post: r },
      });
    });
    return () => {
      live = false;
    };
  }, [slug, builtIn, router]);

  const state: ReadState = loaded?.slug === slug ? loaded.state : { kind: "loading" };
  const title = state.kind === "ready" ? state.post.title : null;
  useEffect(() => {
    if (title) document.title = `${title} | NLBS Blog`;
  }, [title]);
  return <ReadPostLayout state={state} aside={aside} siteUrl={siteUrl} />;
}
