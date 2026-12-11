"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Logo from "@/components/brand/Logo";
import SplitHeadline from "@/components/motion/SplitHeadline";
import PostBody, { inline } from "./PostBody";
import PostCard from "./PostCard";
import PostCover from "./PostCover";
import { formatPostDate, headingIds, isCompanyAuthor, postPath, readingMinutes, type Post, type PostSummary } from "@/data/journal";
import { COMPANY } from "@/data/site";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/**
 * A Journal article: opener with topic, title and meta,
 * a wide cover, sticky contents that track the section in view, the
 * body in brand typography, tags and share, then related articles.
 * `modifiedAt` ("YYYY-MM-DD") adds an "Updated" date when it's after publishing.
 */
export default function ArticleView({ post, modifiedAt, related, children }: { post: Post; modifiedAt?: string; related: PostSummary[]; children?: ReactNode }) {
  const byCompany = isCompanyAuthor(post.author);
  const updated = modifiedAt && modifiedAt > post.publishedAt ? modifiedAt : null;
  const rootRef = useRef<HTMLElement>(null);
  const headings = useMemo(() => {
    const ids = headingIds(post.blocks);
    return post.blocks.flatMap((block, index) => (block.type === "heading" && block.level === 2 ? [{ id: ids.get(index)!, text: block.text }] : []));
  }, [post.blocks]);
  const [active, setActive] = useState(headings[0]?.id ?? "");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const nodes = headings.map((heading) => document.getElementById(heading.id)).filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [headings]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-article-fade]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08, delay: 0.35, ease: "nx.expo" });
        gsap.fromTo("[data-article-cover]", { clipPath: "inset(12% 8% 0% 8% round 2rem)" }, { clipPath: "inset(0% 0% 0% 0% round 1.75rem)", duration: 1.5, delay: 0.45, ease: "nx.expo" });
      });
    },
    { scope: rootRef },
  );

  const url = `${COMPANY.url}${postPath(post.slug)}`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — nothing to do */
    }
  };

  return (
    <main ref={rootRef} data-surface="brand" className="relative overflow-x-clip text-ink">
      <article>
        <header className="relative pt-32 md:pt-40">
          <div className="mx-auto max-w-shell px-gutter">
            <nav data-article-fade aria-label="Breadcrumb" className="text-[0.8125rem] text-ink-faint">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/blog" className="nx-underline hover:text-ink">
                    Journal
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-ink-dim">{post.topic}</li>
              </ol>
            </nav>
            <SplitHeadline as="h1" by="words" immediate delay={0.15} lines={[post.title]} className="mt-6 max-w-[22ch] text-display-sm text-ink md:text-display" />
            <p data-article-fade className="mt-6 max-w-[62ch] text-lead text-ink-dim">
              {post.excerpt}
            </p>
            <div data-article-fade className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line pt-6 text-[0.875rem]">
              <span className="flex items-center gap-3">
                {byCompany ? (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-[0.8125rem]">
                    <Logo variant="mark" idSuffix="byline" />
                  </span>
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-sweep text-[0.75rem] font-semibold text-white">
                    {post.author.name
                      .split(/\s+/)
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                )}
                <span>
                  {byCompany ? (
                    <Link href="/about" className="nx-underline block font-medium text-ink">
                      {post.author.name}
                    </Link>
                  ) : (
                    <span className="block font-medium text-ink">{post.author.name}</span>
                  )}
                  {post.author.role && <span className="block text-ink-faint">{post.author.role}</span>}
                </span>
              </span>
              <span>
                <span className="block text-eyebrow uppercase text-ink-faint">Published</span>
                <time dateTime={post.publishedAt} className="text-ink">
                  {formatPostDate(post.publishedAt)}
                </time>
              </span>
              {updated && (
                <span>
                  <span className="block text-eyebrow uppercase text-ink-faint">Updated</span>
                  <time dateTime={updated} className="text-ink">
                    {formatPostDate(updated)}
                  </time>
                </span>
              )}
              <span>
                <span className="block text-eyebrow uppercase text-ink-faint">Reading time</span>
                <span className="text-ink">{readingMinutes(post)} min read</span>
              </span>
            </div>
            <div data-article-cover className="relative mt-12 overflow-hidden rounded-[1.75rem] border border-line">
              <PostCover post={post} size="lg" priority describe className="aspect-[4/3] sm:aspect-[21/9]" />
            </div>
          </div>
        </header>

        <div id="article-body" className="mx-auto grid max-w-shell gap-12 px-gutter py-16 md:py-24 lg:grid-cols-12 lg:gap-16">
          <aside className="lg:col-span-4">
            <div className="space-y-10 lg:sticky lg:top-32">
              {headings.length > 0 && (
                <nav aria-label="In this article">
                  <p className="text-eyebrow uppercase text-ink-faint">In this article</p>
                  <ol className="mt-5 space-y-1 border-l border-line">
                    {headings.map((heading, index) => {
                      const current = heading.id === active;
                      return (
                        <li key={heading.id}>
                          <a
                            href={`#${heading.id}`}
                            aria-current={current ? "location" : undefined}
                            className={cn(
                              "-ml-px flex items-baseline gap-3 border-l py-2 pl-4 text-[0.9375rem] transition-colors duration-300",
                              current ? "border-brand font-medium text-ink" : "border-transparent text-ink-dim hover:text-ink",
                            )}
                          >
                            <span className={cn("text-[0.75rem] tabular-nums", current ? "text-brand" : "text-ink-faint")}>{String(index + 1).padStart(2, "0")}</span>
                            <span>{inline(heading.text)}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </nav>
              )}
              <div>
                <p className="text-eyebrow uppercase text-ink-faint">Share</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="rounded-full border border-line bg-white/80 px-4 py-2 text-[0.8125rem] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
                  >
                    {copied ? "Link copied ✓" : "Copy link"}
                  </button>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-line bg-white/80 px-4 py-2 text-[0.8125rem] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
                  >
                    LinkedIn ↗
                  </a>
                  <a
                    href={`https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(post.title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-line bg-white/80 px-4 py-2 text-[0.8125rem] font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
                  >
                    X ↗
                  </a>
                </div>
              </div>
            </div>
          </aside>

          {/* min-w-0: a wide table scrolls inside its own frame instead of stretching the column past the screen. */}
          <div className="min-w-0 lg:col-span-8">
            <PostBody blocks={post.blocks} className="max-w-[68ch]" />

            {post.tags.length > 0 && (
              <ul className="mt-14 flex flex-wrap gap-2 border-t border-line pt-8">
                {post.tags.map((tag) => (
                  <li key={tag} className="rounded-full border border-line bg-white/80 px-3.5 py-1.5 text-[0.8125rem] text-ink-dim">
                    #{tag}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related-posts" className="relative border-t border-line py-section">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />
          <div className="mx-auto max-w-shell px-gutter">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="related-posts" className="text-display-sm text-ink">
                Keep reading.
              </h2>
              <Link href="/blog" className="nx-cta nx-cta--outline">
                <span>All Journal articles</span>
                <span className="nx-arrow" aria-hidden="true">
                  ↗
                </span>
              </Link>
            </div>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <li key={item.slug}>
                  <PostCard post={item} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {children}
    </main>
  );
}
