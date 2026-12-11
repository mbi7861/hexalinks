import Link from "next/link";
import PostCard from "@/components/blog/PostCard";
import type { PostSummary } from "@/data/journal";

/**
 * Journal articles written about this project (any article that links to the
 * case study), so the case study and its build notes link both ways.
 */
export default function CaseStudyBuildNotes({ title, posts }: { title: string; posts: PostSummary[] }) {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="case-build-notes" className="relative border-t border-line py-section">
      <div className="mx-auto max-w-shell px-gutter">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
              <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
              From the Journal
            </p>
            <h2 id="case-build-notes" className="mt-5 text-display-sm text-ink">
              Build notes on {title}.
            </h2>
          </div>
          <Link href="/blog" className="nx-cta nx-cta--outline">
            <span>All Journal articles</span>
            <span className="nx-arrow" aria-hidden="true">
              ↗
            </span>
          </Link>
        </div>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.slug}>
              <PostCard post={post} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
