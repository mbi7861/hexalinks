import Link from "next/link";
import type { ReactNode } from "react";
import PostBody from "@/components/blog/PostBody";
import PostCard from "@/components/blog/PostCard";
import SplitHeadline from "@/components/motion/SplitHeadline";
import { FramedImage } from "@/components/portfolio/Media";
import { headingIds, plain, type PostSummary } from "@/data/journal";
import { offeringAnchor } from "@/data/offerings";
import { ATTRIBUTION_LABELS, PROJECT_CATEGORY_LABELS, projectPath, type Project } from "@/data/portfolio";
import type { PublishedServicePage } from "@/lib/server/services-repo";
import { entranceDelay } from "@/lib/motion";

/**
 * A service's own page (/services/<slug>): heading and intro with the call to
 * action, the write-up with its contents list, then the case studies and
 * Journal articles picked for it. Server-rendered; the opener enters with CSS.
 */
export default function ServicePageView({ page, projects, posts, children }: { page: PublishedServicePage; projects: Project[]; posts: PostSummary[]; children?: ReactNode }) {
  const ids = headingIds(page.blocks);
  const headings = page.blocks.flatMap((block, index) => (block.type === "heading" && block.level === 2 ? [{ id: ids.get(index)!, text: block.text }] : []));
  const contact = `/contact?service=${encodeURIComponent(page.enquiry)}`;

  return (
    <main data-surface="brand" className="relative overflow-x-clip text-ink">
      <article>
        <header className="relative pt-32 md:pt-40">
          <div className="mx-auto max-w-shell px-gutter">
            <nav aria-label="Breadcrumb" style={entranceDelay(0.05)} className="nx-rise text-[0.8125rem] text-ink-faint">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/services" className="nx-underline hover:text-ink">
                    Services
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-ink-dim">{page.title}</li>
              </ol>
            </nav>
            <SplitHeadline as="h1" immediate delay={0.15} lines={[page.heading]} className="mt-6 max-w-[22ch] text-display-sm text-ink md:text-display" />
            <p style={entranceDelay(0.45)} className="nx-rise mt-6 max-w-[62ch] text-lead text-ink-dim">
              {page.intro}
            </p>
            <div style={entranceDelay(0.55)} className="nx-rise mt-10 flex flex-wrap items-center gap-3">
              <Link href={contact} className="nx-cta nx-cta--solid nx-cta--lg">
                <span>Discuss {page.title}</span>
                <span className="nx-arrow" aria-hidden="true">
                  ↗
                </span>
              </Link>
              <Link href={`/services#${offeringAnchor(page.title)}`} className="nx-cta nx-cta--outline nx-cta--lg">
                <span>All services</span>
              </Link>
            </div>
            {page.tags.length > 0 && (
              <ul aria-label="Includes" style={entranceDelay(0.65)} className="nx-rise mt-12 flex flex-wrap gap-2 border-t border-line pt-6">
                {page.tags.map((tag) => (
                  <li key={tag} className="flex items-center gap-2.5 rounded-full border border-line bg-white/80 px-3.5 py-1.5 text-[0.875rem] text-ink-dim">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-brand" />
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>

        <div className="mx-auto grid max-w-shell gap-12 px-gutter py-16 md:py-24 lg:grid-cols-12 lg:gap-16">
          <aside className="lg:col-span-4">
            <div className="space-y-10 lg:sticky lg:top-32">
              {headings.length > 0 && (
                <nav aria-label="On this page">
                  <p className="text-eyebrow uppercase text-ink-faint">On this page</p>
                  <ol className="mt-5 space-y-1 border-l border-line">
                    {headings.map((heading, index) => (
                      <li key={heading.id}>
                        <a href={`#${heading.id}`} className="-ml-px flex items-baseline gap-3 border-l border-transparent py-2 pl-4 text-[0.9375rem] text-ink-dim transition-colors duration-300 hover:border-brand hover:text-ink">
                          <span className="text-[0.75rem] tabular-nums text-ink-faint">{String(index + 1).padStart(2, "0")}</span>
                          <span>{plain(heading.text)}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}
              <div className="nx-card bg-white p-6">
                <p className="text-[1.0625rem] font-medium tracking-[-0.02em] text-ink">Ready to hand it over?</p>
                <p className="mt-2 text-[0.9375rem] leading-[1.6] text-ink-dim">Tell us about your trucks and lanes. The contact form opens with {page.title} already selected.</p>
                <Link href={contact} className="nx-cta nx-cta--outline mt-5">
                  <span>Get started</span>
                </Link>
              </div>
            </div>
          </aside>

          {/* min-w-0: a wide table scrolls inside its own frame instead of stretching the column. */}
          <div className="min-w-0 lg:col-span-8">
            <PostBody blocks={page.blocks} className="max-w-[68ch]" />
          </div>
        </div>
      </article>

      {projects.length > 0 && (
        <section aria-labelledby="service-work" className="relative border-t border-line py-section">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />
          <div className="mx-auto max-w-shell px-gutter">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
                  <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
                  Related work
                </p>
                <h2 id="service-work" className="mt-5 text-display-sm text-ink">
                  Built by the team.
                </h2>
              </div>
              <Link href="/projects" className="nx-cta nx-cta--outline">
                <span>All work</span>
                <span className="nx-arrow" aria-hidden="true">
                  ↗
                </span>
              </Link>
            </div>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <li key={project.slug}>
                  {/* Only the title is the link (stretched over the card), so its text is "<project> case study". */}
                  <article className="nx-card group relative flex h-full flex-col overflow-hidden bg-white transition-transform duration-500 ease-out-expo focus-within:ring-4 focus-within:ring-brand/25 hover:-translate-y-1 hover:border-line-strong">
                    <div className="relative aspect-[16/10] overflow-hidden bg-paper-2">
                      <FramedImage image={project.cover} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="mt-3 text-[1.25rem] font-medium leading-[1.25] tracking-[-0.025em] text-ink transition-colors duration-500 group-hover:text-brand-deep">
                        <Link href={projectPath(project.slug)} className="after:absolute after:inset-0 after:z-10 after:content-[''] focus-visible:outline-none">
                          {project.title} case study
                        </Link>
                      </h3>
                      <p className="order-first text-eyebrow uppercase text-ink-faint">
                        {PROJECT_CATEGORY_LABELS[project.category]} · {ATTRIBUTION_LABELS[project.attribution]}
                      </p>
                      <p className="mt-3 line-clamp-3 flex-1 text-[0.9375rem] leading-[1.6] text-ink-dim">{project.summary}</p>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {posts.length > 0 && (
        <section aria-labelledby="service-articles" className="relative border-t border-line py-section">
          <div className="mx-auto max-w-shell px-gutter">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
                  <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
                  From the Journal
                </p>
                <h2 id="service-articles" className="mt-5 text-display-sm text-ink">
                  Further reading.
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
      )}
      {children}
    </main>
  );
}
