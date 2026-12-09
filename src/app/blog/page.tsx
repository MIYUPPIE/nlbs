import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { blogPosts } from "@/data/blog";
import { FollowNlbs } from "@/components/blog/FollowNlbs";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "NLBS Blog",
  description:
    "News from the Nigeria Leadership Business Summit 2027: the new date, the Startup Pitch Arena, registration and more. Follow NLBS on our social channels.",
  path: "/blog",
});

export default function BlogPage() {
  return (
    <>
      <PageHero
        eyebrow="NLBS Blog"
        title="Summit news"
        lead="Announcements from the Nigeria 2.0 team, newest first."
      />
      <section aria-label="Posts" className="surface-light bg-ivory py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <ol className="space-y-5 lg:col-span-8">
              {blogPosts.map((p) => (
                <li key={p.slug}>
                  <article className="group relative rounded-3xl border border-line bg-white p-8 transition-colors hover:border-gold-ink">
                    <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.16em] text-gold-ink uppercase">
                      {p.tag}
                      <span aria-hidden="true">·</span>
                      <time dateTime={p.date} className="text-muted">
                        {p.dateDisplay}
                      </time>
                    </p>
                    <h2 className="mt-3 font-display text-3xl text-navy-950">
                      <Link href={`/blog/${p.slug}`} className="after:absolute after:inset-0">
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
            <aside className="lg:col-span-4">
              <FollowNlbs className="lg:sticky lg:top-28" />
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}
