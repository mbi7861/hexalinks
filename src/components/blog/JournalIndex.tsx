"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Flip } from "gsap/Flip";
import PostCard from "./PostCard";
import PostCover from "./PostCover";
import { formatPostDate, postPath, type PostSummary } from "@/data/journal";
import { gsap, MQ, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") gsap.registerPlugin(Flip);

const PAGE = 9;

/**
 * The Journal: the featured (or latest) article large, then every other one in
 * a grid with topic filters, search and "load more". Filtering reflows the grid
 * with GSAP Flip, so cards glide to their new places instead of jumping.
 * Articles arrive newest first from the database.
 *
 * Every matching card is rendered; "load more" only un-hides them. That keeps
 * a link to every article in the server HTML, where crawlers can follow it.
 */
export default function JournalIndex({ posts }: { posts: PostSummary[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  const featured = posts.find((post) => post.featured) ?? posts[0];
  const rest = useMemo(() => posts.filter((post) => post !== featured), [posts, featured]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rest.filter((post) => (topic === "all" || post.topic === topic) && (!q || `${post.title} ${post.excerpt} ${post.topic} ${post.tags.join(" ")}`.toLowerCase().includes(q)));
  }, [rest, topic, query]);

  // Topics by how many articles they have, then A–Z.
  const topics = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of rest) map.set(post.topic, (map.get(post.topic) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [rest]);

  const captureLayout = () => {
    if (gridRef.current) flipState.current = Flip.getState(gridRef.current.querySelectorAll("[data-post]"));
  };

  useLayoutEffect(() => {
    if (!flipState.current) return;
    Flip.from(flipState.current, {
      duration: prefersReducedMotion() ? 0 : 0.7,
      ease: "nx.expo",
      absolute: true,
      onEnter: (elements) => gsap.fromTo(elements, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.6, ease: "nx.expo" }),
      onLeave: (elements) => gsap.to(elements, { opacity: 0, scale: 0.94, duration: 0.3 }),
    });
    flipState.current = null;
  }, [topic, query, shown]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-feature]", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.2, ease: "nx.expo", scrollTrigger: { trigger: "[data-feature]", start: "top 85%", once: true } });
      });
    },
    { scope: rootRef },
  );

  if (!featured) {
    return (
      <section id="all-posts" aria-labelledby="journal-empty" className="relative pb-section">
        <div className="mx-auto max-w-shell px-gutter">
          <div className="nx-card relative overflow-hidden bg-white px-6 py-16 text-center md:py-24">
            <div aria-hidden="true" className="nx-grid-lines absolute inset-0 opacity-[0.05]" />
            <div aria-hidden="true" className="relative mx-auto flex h-20 w-20 items-center justify-center">
              <span className="absolute inset-0 animate-[spin_18s_linear_infinite] rounded-full border border-dashed border-brand/40" />
              <span className="absolute inset-3 rounded-full border border-brand/20" />
              <span className="h-2.5 w-2.5 rotate-45 bg-brand" />
            </div>
            <h2 id="journal-empty" className="relative mt-8 text-display-sm text-ink">
              First articles, soon.
            </h2>
            <p className="relative mx-auto mt-4 max-w-[46ch] text-[1rem] leading-[1.7] text-ink-dim">We&apos;re writing up practical guides on dispatching, rates and fleet operations. Until then, see what we do.</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/services" className="nx-cta nx-cta--solid">
                <span>See our services</span>
                <span className="nx-arrow" aria-hidden="true">
                  ↗
                </span>
              </Link>
              <Link href="/contact" className="nx-cta nx-cta--outline">
                <span>Get started</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div ref={rootRef}>
      {featured && (
        <section aria-labelledby="featured-post" className="relative pb-section">
          <div className="mx-auto max-w-shell px-gutter">
            <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
              <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
              {featured.featured ? "Featured" : "Latest"}
            </p>
            <Link data-feature href={postPath(featured.slug)} className="nx-card group mt-6 grid overflow-hidden bg-white hover:border-line-strong lg:grid-cols-12">
              <div className="relative lg:col-span-7">
                <PostCover
                  post={featured}
                  size="lg"
                  zoom
                  className="aspect-[16/10] h-full lg:aspect-auto lg:min-h-[26rem]"
                />
              </div>
              <div className="flex flex-col justify-between gap-8 p-7 md:p-10 lg:col-span-5">
                <div>
                  <p className="text-eyebrow uppercase text-ink-faint">
                    {featured.topic} · {featured.minutes} min read
                  </p>
                  <h2
                    id="featured-post"
                    className="mt-4 text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.035em] text-ink transition-colors duration-500 group-hover:text-brand-deep"
                  >
                    {featured.title}
                  </h2>
                  <p className="mt-5 text-[1rem] leading-[1.7] text-ink-dim">{featured.excerpt}</p>
                </div>
                <p className="flex items-center justify-between border-t border-line pt-5 text-[0.875rem] text-ink-dim">
                  <time dateTime={featured.publishedAt}>{formatPostDate(featured.publishedAt)}</time>
                  <span className="inline-flex items-center gap-2 font-medium text-ink">
                    Read the article
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-line transition-all duration-500 ease-out-expo group-hover:border-transparent group-hover:bg-brand-deep group-hover:text-white"
                    >
                      →
                    </span>
                  </span>
                </p>
              </div>
            </Link>
          </div>
        </section>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="all-posts" className="relative border-t border-line py-section">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />
          <div className="mx-auto max-w-shell px-gutter">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
                  <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
                  Archive
                </p>
                <h2 id="all-posts" className="mt-5 text-display-sm text-ink">
                  Every article.
                </h2>
              </div>
              <label className="relative block w-full lg:w-80">
                <span className="sr-only">Search articles</span>
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => {
                    captureLayout();
                    setQuery(event.target.value);
                    setShown(PAGE);
                  }}
                  placeholder="Search articles"
                  className="h-12 w-full rounded-full border border-line bg-white/90 pl-11 pr-4 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
                />
              </label>
            </div>

            {topics.length > 1 && (
              <div role="tablist" aria-label="Topics" className="mt-8 flex flex-wrap gap-2">
                {[["all", rest.length] as [string, number], ...topics].map(([name, count]) => {
                  const active = topic === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        if (active) return;
                        captureLayout();
                        setTopic(name);
                        setShown(PAGE);
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[0.875rem] font-medium transition-all duration-300",
                        active
                          ? "border-brand-deep bg-brand-deep text-white shadow-[0_10px_24px_-14px_rgba(181,18,27,0.8)]"
                          : "border-line bg-white/80 text-ink-dim hover:border-line-strong hover:text-ink",
                      )}
                    >
                      {name === "all" ? "All topics" : name}
                      <span className={cn("rounded-full px-2 py-0.5 text-[0.75rem] tabular-nums", active ? "bg-white/20" : "bg-ink/[0.06]")}>{count}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {filtered.length === 0 ? (
              <p className="mt-14 rounded-2xl border border-dashed border-line-strong bg-white/50 px-6 py-12 text-center text-[0.9375rem] text-ink-dim">
                {query ? <>No articles match “{query}”.</> : "No articles in this topic yet."}
              </p>
            ) : (
              <ul ref={gridRef} className="relative mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((post, index) => (
                  <li key={post.slug} data-post data-flip-id={post.slug} hidden={index >= shown}>
                    <PostCard post={post} />
                  </li>
                ))}
              </ul>
            )}

            {filtered.length > shown && (
              <div className="mt-12 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    captureLayout();
                    setShown((count) => count + PAGE);
                  }}
                  className="nx-cta nx-cta--outline nx-cta--lg"
                >
                  <span>Load more</span>
                  <span className="text-ink-faint">
                    {shown} / {filtered.length}
                  </span>
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
