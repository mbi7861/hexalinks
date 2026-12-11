"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import SplitHeadline from "@/components/motion/SplitHeadline";
import { FramedImage } from "@/components/portfolio/Media";
import { ATTRIBUTION_LABELS, PROJECT_CATEGORIES, PROJECT_CATEGORY_LABELS, projectPath, type Project, type ProjectCategory } from "@/data/portfolio";
import { gsap, MQ, ScrollTrigger, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { useCursor } from "@/providers/CursorProvider";
import { useLenis } from "@/providers/SmoothScrollProvider";

type Filter = "all" | ProjectCategory;

/**
 * The work as a horizontal gallery.
 *
 * Desktop: the section pins and scrolling moves the reel sideways. Each cover
 * is uncovered by a clip-path wipe as it enters and its artwork drifts against
 * the direction of travel (parallax inside the frame), while a counter and
 * rail track position. Mobile / reduced motion: a vertical sequence.
 * Each card is a short preview; the whole card opens the case study.
 *
 * Filter chips (All, then each platform that has projects) narrow the
 * reel. Changing the filter rebuilds the pinned scroll for the new set and
 * brings the reel back to its first card.
 */
export default function WorkGallery({ projects: allProjects }: { projects: Project[] }) {
  const rootRef = useRef<HTMLElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const changedRef = useRef(false);
  const lenis = useLenis();
  const { setCursorLabel, clearCursor } = useCursor();
  const [filter, setFilter] = useState<Filter>("all");

  const projects = filter === "all" ? allProjects : allProjects.filter((project) => project.category === filter);
  const total = projects.length;
  const allTeam = allProjects.every((project) => project.attribution === "team");
  const counts = Object.fromEntries(PROJECT_CATEGORIES.map((category) => [category, allProjects.filter((project) => project.category === category).length])) as Record<ProjectCategory, number>;
  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All work", count: allProjects.length },
    // Only platforms that have projects get a chip — an empty "AI products 0" filter reads as a gap.
    ...PROJECT_CATEGORIES.filter((category) => counts[category] > 0).map((category) => ({ value: category, label: `${PROJECT_CATEGORY_LABELS[category]}s`, count: counts[category] })),
  ];

  const choose = (next: Filter) => {
    if (next === filter) return;
    const root = rootRef.current;
    // Leave the pinned reel first: rebuilding the pin while inside it strands the
    // track mid-way. Jump to just before the reel starts, then swap the projects.
    if (root) {
      const top = root.getBoundingClientRect().top + window.scrollY - 2;
      if (window.scrollY > top) {
        if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
        else window.scrollTo(0, top);
      }
    }
    requestAnimationFrame(() => {
      changedRef.current = true;
      setFilter(next);
    });
  };

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-gallery-card]");
      const mm = gsap.matchMedia();

      mm.add(MQ.desktop, () => {
        const pin = root.querySelector<HTMLElement>("[data-gallery-pin]");
        const track = root.querySelector<HTMLElement>("[data-gallery-track]");
        const bar = root.querySelector<HTMLElement>("[data-gallery-bar]");
        if (!pin || !track || !bar) return;

        const distance = () => Math.max(track.scrollWidth - window.innerWidth, 0);
        const setBar = gsap.quickSetter(bar, "scaleX");
        // A rebuilt reel starts at its first card.
        setBar(0);
        if (counterRef.current) counterRef.current.textContent = "01";

        const slide = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            pin: true,
            start: "top top",
            end: () => `+=${distance() * 1.1}`,
            scrub: 1,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              setBar(self.progress);
              const current = Math.min(total, Math.round(self.progress * (total - 1)) + 1);
              if (counterRef.current) counterRef.current.textContent = String(current).padStart(2, "0");
            },
          },
        });

        cards.forEach((card) => {
          const media = card.querySelector("[data-gallery-media]");
          const art = card.querySelector("[data-gallery-art]");
          const label = card.querySelector("[data-gallery-label]");

          gsap.fromTo(
            media,
            { clipPath: "inset(0% 0% 0% 100% round 1.25rem)" },
            {
              clipPath: "inset(0% 0% 0% 0% round 1.25rem)",
              ease: "none",
              scrollTrigger: { trigger: card, containerAnimation: slide, start: "left 105%", end: "left 60%", scrub: true },
            },
          );
          // Scaled enough that the drift never shows the backdrop's edge.
          gsap.fromTo(
            art,
            { xPercent: 7, scale: 1.25 },
            {
              xPercent: -7,
              scale: 1.25,
              ease: "none",
              scrollTrigger: { trigger: card, containerAnimation: slide, start: "left right", end: "right left", scrub: true },
            },
          );
          gsap.fromTo(
            label,
            { opacity: 0, y: 30 },
            {
              opacity: 1,
              y: 0,
              ease: "none",
              scrollTrigger: { trigger: card, containerAnimation: slide, start: "left 90%", end: "left 55%", scrub: true },
            },
          );
        });
      });

      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        cards.forEach((card) => {
          gsap.fromTo(
            card.querySelector("[data-gallery-media]"),
            { clipPath: "inset(100% 0% 0% 0% round 1.25rem)" },
            {
              clipPath: "inset(0% 0% 0% 0% round 1.25rem)",
              duration: 1.4,
              scrollTrigger: { trigger: card, start: "top 85%", once: true },
            },
          );
        });
      });

      // After a filter change: re-measure the page for the new pin length (GSAP and
      // Lenis both cache it), then ease the new cards in. The cards themselves fade —
      // never the track, whose transform belongs to the scroll animation.
      if (changedRef.current) {
        changedRef.current = false;
        requestAnimationFrame(() => {
          ScrollTrigger.refresh();
          lenis?.resize();
        });
        if (!prefersReducedMotion()) {
          gsap.fromTo(cards, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, ease: "nx.expo", clearProps: "opacity,transform" });
        }
      }
    },
    { scope: rootRef, dependencies: [filter], revertOnUpdate: true },
  );

  return (
    <section ref={rootRef} id="reel" className="relative scroll-mt-24" aria-labelledby="reel-heading">
      <div data-gallery-pin className="relative flex flex-col justify-center py-section lg:h-screen lg:overflow-hidden lg:py-0">
        <div className="flex flex-col gap-8 px-gutter lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
              <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
              {allTeam ? "Team experience" : "Selected work"}
            </p>
            <SplitHeadline as="h2" id="reel-heading" by="words" lines={["Scroll through", "the work."]} className="mt-6 text-display-sm text-ink" />
          </div>

          <div className="flex flex-col gap-6 lg:items-end">
            <div role="group" aria-label="Show projects" className="flex flex-wrap gap-2 lg:justify-end">
              <span className="sr-only" aria-live="polite">
                Showing {total} {total === 1 ? "project" : "projects"}
              </span>
              {filters.map((option) => {
                const active = filter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    disabled={option.count === 0}
                    onClick={() => choose(option.value)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[0.875rem] font-medium transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-45",
                      active
                        ? "border-brand-deep bg-brand-deep text-white shadow-[0_10px_24px_-14px_rgba(181,18,27,0.8)]"
                        : "border-line bg-white/80 text-ink-dim hover:border-line-strong hover:text-ink",
                    )}
                  >
                    {option.label}
                    <span className={cn("rounded-full px-2 py-0.5 text-[0.75rem] tabular-nums", active ? "bg-white/20" : "bg-ink/[0.06]")}>{String(option.count).padStart(2, "0")}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden w-72 lg:block" aria-hidden="true">
              <div className="flex items-baseline justify-between text-ink-faint">
                <span className="text-eyebrow uppercase">Project</span>
                <span className="text-[1.125rem] tabular-nums text-ink">
                  <span ref={counterRef}>01</span>
                  <span className="text-ink-faint"> / {String(total).padStart(2, "0")}</span>
                </span>
              </div>
              <div className="mt-3 h-px w-full bg-line">
                <div data-gallery-bar className="h-full origin-left scale-x-0 bg-brand-sweep" />
              </div>
            </div>
          </div>
        </div>

        <ol data-gallery-track className="mt-14 flex flex-col gap-16 px-gutter will-change-transform lg:mt-14 lg:w-max lg:flex-row lg:gap-10 lg:pr-[20vw]">
          {projects.map((project, i) => (
            <li key={project.slug} data-gallery-card className="group relative shrink-0 lg:w-[min(58vw,52rem)]" onMouseEnter={() => setCursorLabel("View")} onMouseLeave={() => clearCursor()}>
              <div data-gallery-media className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] border border-line bg-paper-2 lg:aspect-auto lg:h-[56vh]">
                {/* Only the mirrored backdrop drifts; the cover itself never moves, so it is never cut off. */}
                <div data-gallery-art className="absolute inset-0 will-change-transform">
                  <FramedImage layer="backdrop" image={project.cover} sizes="(max-width: 1024px) 100vw, 58vw" />
                </div>
                <FramedImage
                  layer="subject"
                  image={project.cover}
                  priority={i === 0}
                  inset="4%"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  subjectClassName="transition-transform duration-[1200ms] ease-out-expo group-hover:-translate-y-1"
                />

                <p className="absolute left-5 top-5 z-10 rounded-full border border-line bg-white/85 px-3 py-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-ink-dim backdrop-blur-md">
                  {ATTRIBUTION_LABELS[project.attribution]}
                </p>
                {/* Frosted plate so the number reads on light and dark covers alike. */}
                <span
                  aria-hidden="true"
                  className="absolute bottom-5 right-5 z-10 flex items-baseline gap-1.5 rounded-2xl border border-white/70 bg-white/80 px-4 py-2.5 shadow-[0_18px_40px_-20px_rgba(22,24,27,0.55)] backdrop-blur-md transition-transform duration-700 ease-out-expo group-hover:-translate-y-1"
                >
                  <span className="bg-gradient-to-b from-brand-deep to-brand bg-clip-text text-[clamp(2rem,3.4vw,3.25rem)] font-medium leading-none tracking-[-0.05em] text-transparent tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-[0.8125rem] font-medium tabular-nums text-ink-faint">/ {String(total).padStart(2, "0")}</span>
                </span>
              </div>

              <div data-gallery-label className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10">
                <div>
                  <h3 className="text-[1.75rem] font-medium tracking-[-0.03em] text-ink md:text-[2.25rem]">{project.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] text-brand-deep">
                    {PROJECT_CATEGORY_LABELS[project.category]} · {project.year}
                  </p>
                </div>
                <div>
                  <p className="line-clamp-2 max-w-[44ch] text-[1rem] leading-[1.6] text-ink-dim">{project.summary}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-[0.875rem] font-medium text-ink">
                    View case study
                    <span aria-hidden="true" className="transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </div>
              </div>

              {/* The whole card opens the case study. */}
              <Link href={projectPath(project.slug)} className="absolute inset-0 z-20 rounded-[1.25rem] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25">
                <span className="sr-only">{`${project.title} case study`}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
