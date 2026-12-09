import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { blogPostBySlug, blogPosts, shareLinks } from "@/data/blog";
import { FollowNlbs } from "@/components/blog/FollowNlbs";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { GoldButton } from "@/components/ui/GoldButton";
import { pageMetadata } from "@/lib/metadata";
import { siteUrl } from "@/lib/site";

/** One page per post, built at export time. */
export const dynamicParams = false;

export function generateStaticParams() {
  return blogPosts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = blogPostBySlug((await params).slug);
  if (!p) return {};
  return pageMetadata({ title: p.title, description: p.summary, path: `/blog/${p.slug}` });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = blogPostBySlug((await params).slug);
  if (!p) notFound();
  const url = `${siteUrl}/blog/${p.slug}`;

  return (
    <>
      <PageHero eyebrow={`NLBS Blog · ${p.tag}`} title={p.title} lead={p.summary} />
      <section aria-label="Post" className="surface-light bg-ivory py-16 sm:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <article className="rounded-3xl border border-line bg-white p-8 sm:p-12 lg:col-span-8">
              <p className="text-sm text-muted">
                Published <time dateTime={p.date}>{p.dateDisplay}</time>
              </p>
              <div className="mt-6 space-y-5 text-lg leading-relaxed text-ink">
                {p.body.map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>
              {p.cta && (
                <GoldButton href={p.cta.href} size="lg" className="mt-10">
                  {p.cta.label}
                </GoldButton>
              )}
              <div className="mt-10 border-t border-line pt-6">
                <h2 className="text-xs font-semibold tracking-[0.2em] text-gold-ink uppercase">
                  Share this post
                </h2>
                <ul className="mt-4 flex flex-wrap gap-2" data-testid="share-links">
                  {shareLinks(url, p.title).map((s) => (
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
              <Link
                href="/blog"
                className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700 hover:underline"
              >
                <ArrowLeft aria-hidden="true" className="size-3.5" />
                All posts
              </Link>
            </article>
            <aside className="lg:col-span-4">
              <FollowNlbs className="lg:sticky lg:top-28" />
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}
