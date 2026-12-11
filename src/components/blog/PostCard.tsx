import Link from "next/link";
import PostCover from "./PostCover";
import { formatPostDate, postPath, type PostSummary } from "@/data/journal";

/**
 * A Journal article in a grid: cover, read time, title, excerpt, date. Only the
 * title is the link (its ::after stretches over the card), so the link's text
 * is the article title rather than the whole card run together.
 */
export default function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="nx-card group relative flex h-full flex-col overflow-hidden bg-white transition-transform duration-500 ease-out-expo focus-within:ring-4 focus-within:ring-brand/25 hover:-translate-y-1 hover:border-line-strong">
      <PostCover post={post} size="sm" zoom className="aspect-[16/10]" />
      <div className="flex flex-1 flex-col p-6">
        {/* Title first in the HTML; read time shown above it. */}
        <h3 className="mt-3 text-[1.25rem] font-medium leading-[1.25] tracking-[-0.025em] text-ink transition-colors duration-500 group-hover:text-brand-deep">
          <Link href={postPath(post.slug)} className="after:absolute after:inset-0 after:z-10 after:content-[''] focus-visible:outline-none">
            {post.title}
          </Link>
        </h3>
        <p className="order-first text-eyebrow uppercase text-ink-faint">{post.minutes} min read</p>
        <p className="mt-3 line-clamp-2 flex-1 text-[0.9375rem] leading-[1.6] text-ink-dim">{post.excerpt}</p>
        <p className="mt-6 flex items-center justify-between text-[0.8125rem] text-ink-faint">
          <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
          <span aria-hidden="true" className="nx-arrow text-ink transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
            →
          </span>
        </p>
      </div>
    </article>
  );
}
