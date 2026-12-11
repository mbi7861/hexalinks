"use client";

import Link from "next/link";
import { useRef } from "react";
import SplitHeadline from "@/components/motion/SplitHeadline";
import { FramedImage } from "./Media";
import { ATTRIBUTION_LABELS, CATEGORY_SERVICE_ANCHOR, PROJECT_CATEGORY_LABELS, type Project } from "@/data/portfolio";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/** The service each kind of project belongs to; the page passes that service's own page as `serviceHref` when one is published. */
const CATEGORY_SERVICE: Record<Project["category"], { href: string; label: string }> = {
  mobile: { href: `/services#${CATEGORY_SERVICE_ANCHOR.mobile}`, label: "Mobile app development" },
  web: { href: `/services#${CATEGORY_SERVICE_ANCHOR.web}`, label: "Web development" },
  ai: { href: `/services#${CATEGORY_SERVICE_ANCHOR.ai}`, label: "AI & automation" },
};

/**
 * Case-study opener: breadcrumb, labels, the title split in, tagline and
 * summary, facts — then the cover uncovered by a clip-path that opens from the
 * centre, with the image drifting inside its frame as the page scrolls.
 */
export default function CaseStudyHero({ project, serviceHref }: { project: Project; serviceHref?: string }) {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-hero-fade]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08, delay: 0.35, ease: "nx.expo" });
        gsap.fromTo(
          "[data-cover]",
          { clipPath: "inset(18% 10% 0% 10% round 2rem)" },
          { clipPath: "inset(0% 0% 0% 0% round 1.75rem)", duration: 1.6, delay: 0.5, ease: "nx.expo" }
        );
        const scrub = { trigger: "[data-cover]", start: "top bottom", end: "bottom top", scrub: true };
        // The blurred backdrop drifts and breathes; the image itself only glides, so it is never cropped.
        gsap.fromTo("[data-cover-backdrop]", { yPercent: -4, scale: 1.08 }, { yPercent: 4, scale: 1.02, ease: "none", scrollTrigger: scrub });
        gsap.fromTo("[data-cover-subject]", { yPercent: -2.5 }, { yPercent: 2.5, ease: "none", scrollTrigger: scrub });
      });
    },
    { scope: rootRef }
  );

  const service = CATEGORY_SERVICE[project.category];
  const facts = [
    {
      term: "Platform",
      detail: (
        <Link href={serviceHref ?? service.href} className="nx-underline hover:text-brand-deep">
          {service.label}
        </Link>
      ),
    },
    { term: "Year", detail: project.year },
    { term: "Screens", detail: String(project.screens.length).padStart(2, "0") },
    { term: "Attribution", detail: ATTRIBUTION_LABELS[project.attribution] },
  ];

  return (
    <section ref={rootRef} aria-labelledby="case-title" className="relative pt-32 md:pt-40">
      <div className="mx-auto max-w-shell px-gutter">
        <nav data-hero-fade aria-label="Breadcrumb" className="text-[0.8125rem] text-ink-faint">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/projects" className="nx-underline hover:text-ink">
                Work
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink-dim">
              {project.title}
            </li>
          </ol>
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p data-hero-fade className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-deep px-3 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-white">
                {PROJECT_CATEGORY_LABELS[project.category]}
              </span>
              <span className="rounded-full border border-line bg-white/70 px-3 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-ink-dim">
                {ATTRIBUTION_LABELS[project.attribution]}
              </span>
              <span className="rounded-full border border-line bg-white/70 px-3 py-1 text-[0.6875rem] font-medium tabular-nums tracking-[0.12em] text-ink-dim">
                {project.year}
              </span>
            </p>
            <SplitHeadline as="h1" id="case-title" immediate delay={0.2} lines={[project.title]} className="mt-6 text-display text-ink" />
            <p data-hero-fade className="mt-5 text-[clamp(1.125rem,1.8vw,1.5rem)] font-medium tracking-[-0.02em] text-brand-deep">
              {project.tagline}
            </p>
          </div>
          <p data-hero-fade className="max-w-[46ch] text-lead text-ink-dim lg:col-span-4">
            {project.summary}
          </p>
        </div>

        <dl data-hero-fade className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-line pt-7 sm:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.term}>
              <dt className="text-eyebrow uppercase text-ink-faint">{fact.term}</dt>
              <dd className="mt-2 text-[0.9375rem] text-ink">{fact.detail}</dd>
            </div>
          ))}
        </dl>

        <div data-cover className="relative mt-12 aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-line bg-paper-2 sm:aspect-[16/9]">
          <FramedImage
            image={project.cover}
            priority
            inset="3%"
            sizes="(max-width: 1280px) 100vw, 1280px"
            backdropClassName="will-change-transform"
            subjectClassName="will-change-transform"
            backdropProps={{ "data-cover-backdrop": true }}
            subjectProps={{ "data-cover-subject": true }}
          />
        </div>
      </div>
    </section>
  );
}
