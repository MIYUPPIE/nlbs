import type { Metadata } from "next";
import { Suspense } from "react";
import { blogPosts } from "@/data/blog";
import { FollowNlbs } from "@/components/blog/FollowNlbs";
import { DashboardPostView, ReadPostLayout } from "@/components/blog/DashboardPostView";
import { pageMetadata } from "@/lib/metadata";
import { siteUrl } from "@/lib/site";

/**
 * Posts published from the dashboard (central-backend, NLBS > Blog posts).
 * One static page reads the slug from ?p=, because a static export cannot
 * prebuild a page for a post written after the build.
 */
const base = pageMetadata({
  title: "NLBS Blog",
  description: "News from the Nigeria Leadership Business Summit 2027.",
  path: "/blog/read",
});

// No canonical: each ?p= is its own post (the layout's canonical "/" must not apply).
export const metadata: Metadata = { ...base, alternates: { canonical: null } };

export default function ReadPostPage() {
  const aside = <FollowNlbs className="lg:sticky lg:top-28" />;
  return (
    <Suspense fallback={<ReadPostLayout state={{ kind: "loading" }} aside={aside} siteUrl={siteUrl} />}>
      <DashboardPostView aside={aside} siteUrl={siteUrl} builtInSlugs={blogPosts.map((p) => p.slug)} />
    </Suspense>
  );
}
