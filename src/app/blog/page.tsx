import { blogPosts } from "@/data/blog";
import { OpenCalls } from "@/components/sections/OpenCalls";
import { BlogFeed } from "@/components/blog/BlogFeed";
import { FollowNlbs } from "@/components/blog/FollowNlbs";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { builtInFeed } from "@/lib/blog-feed";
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
            <BlogFeed builtIn={builtInFeed(blogPosts)} />
            <aside className="lg:col-span-4">
              <FollowNlbs className="lg:sticky lg:top-28" />
            </aside>
          </div>
        </Container>
      </section>
      <OpenCalls />
    </>
  );
}
