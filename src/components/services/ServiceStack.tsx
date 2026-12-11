"use client";

import Link from "next/link";
import { useRef } from "react";
import ServiceGlyph from "@/components/home/ServiceGlyph";
import SectionIntro from "@/components/experience/SectionIntro";
import { offeringAnchor, type Offering, type ServicesSectionContent } from "@/data/offerings";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/** Where each panel sticks, as a fraction of the viewport height. */
const STICK_TOP = 0.12;

/**
 * The six services as a deck of stacked panels.
 *
 * Desktop: each panel sticks near the top while the next one slides up over
 * it; the covered panel sinks back (scale + dim) on a scrub, so the stack has
 * depth. Each panel shows its service icon as an inline SVG (no image or
 * Lottie file to fail loading); the strokes draw in when the panel arrives.
 *
 * Mobile / reduced motion: a plain vertical list, glyphs fully drawn.
 */
export default function ServiceStack({ offerings, heading }: { offerings: Offering[]; heading: ServicesSectionContent }) {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const panels = gsap.utils.toArray<HTMLElement>("[data-service-panel]");
      const mm = gsap.matchMedia();

      mm.add(MQ.desktop, () => {
        panels.forEach((panel, i) => {
          const next = panels[i + 1];
          if (!next) return;
          // Scale the card and fade in an opaque veil — never the card's own
          // opacity, or the panels underneath would show through.
          gsap
            .timeline({
              scrollTrigger: {
                trigger: next,
                start: "top bottom",
                end: () => `top ${window.innerHeight * STICK_TOP}px`,
                scrub: true,
                invalidateOnRefresh: true,
              },
            })
            .to(panel.querySelector("[data-panel-card]"), { scale: 0.92, ease: "none" }, 0)
            .to(panel.querySelector("[data-panel-veil]"), { opacity: 0.7, ease: "none" }, 0);
        });
      });

      mm.add(MQ.motion, () => {
        panels.forEach((panel) => {
          gsap.from(panel.querySelectorAll("[data-panel-reveal]"), {
            opacity: 0,
            y: 36,
            duration: 1,
            stagger: 0.08,
            scrollTrigger: { trigger: panel, start: "top 72%", once: true },
          });
        });
      });
    },
    { scope: rootRef }
  );

  return (
    <section ref={rootRef} id="disciplines" className="relative scroll-mt-24 py-section" aria-labelledby="disciplines-heading">
      <div className="mx-auto max-w-shell px-gutter">
        <SectionIntro
          id="disciplines-heading"
          eyebrow={heading.pageEyebrow}
          lines={heading.headline.filter((line) => line.trim())}
          description={heading.description}
        />

        <div className="mt-16 lg:mt-24">
          {offerings.map((offering, i) => (
            <article
              key={offering.index}
              id={offeringAnchor(offering.title)}
              data-service-panel
              aria-labelledby={`service-${offering.index}`}
              // lg:top-[12vh] must match STICK_TOP.
              className="relative mb-6 lg:sticky lg:top-[12vh] lg:mb-[14vh] lg:last:mb-0"
              style={{ zIndex: i + 1 }}
            >
              {/* GSAP scales this wrapper; the card inside keeps its own CSS hover transitions. */}
              <div data-panel-card className="origin-top will-change-transform">
              <div className="nx-card grid gap-10 bg-white p-7 md:p-10 lg:min-h-[74vh] lg:grid-cols-12 lg:gap-14 lg:p-14">
                <div
                  data-panel-veil
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 bg-paper-3 opacity-0"
                />
                <div className="flex flex-col lg:col-span-7">
                  <p className="flex items-center gap-4 text-eyebrow uppercase text-ink-faint">
                    <span className="tabular-nums text-brand">{offering.index}</span>
                    <span aria-hidden="true" className="h-px w-10 bg-line-strong" />
                    {String(offerings.length).padStart(2, "0")}
                  </p>

                  <h3
                    id={`service-${offering.index}`}
                    data-panel-reveal
                    className="mt-8 text-display-sm text-ink"
                  >
                    {offering.title}
                  </h3>

                  <p data-panel-reveal className="mt-6 max-w-[46ch] text-lead text-ink-dim">
                    {offering.description}
                  </p>

                  <ul
                    data-panel-reveal
                    className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2"
                  >
                    {offering.tags.map((tag) => (
                      <li
                        key={tag}
                        className="flex items-center gap-3 bg-white px-5 py-4 text-[0.9375rem] text-ink"
                      >
                        <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-brand" />
                        {tag}
                      </li>
                    ))}
                  </ul>

                  <div data-panel-reveal className="mt-auto flex flex-wrap gap-3 pt-10">
                    {offering.page && (
                      <Link href={offering.page} className="nx-cta nx-cta--solid">
                        <span>{offering.title} in detail</span>
                        <span className="nx-arrow" aria-hidden="true">→</span>
                      </Link>
                    )}
                    <Link href="/contact" className="nx-cta nx-cta--outline">
                      <span>Discuss {offering.title}</span>
                      <span className="nx-arrow" aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div aria-hidden="true" className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-line bg-paper-2">
                    {/* Hexagon frame from the logo, with the service icon inside. */}
                    <svg viewBox="0 0 100 100" fill="none" className="absolute inset-[12%] h-[76%] w-[76%]">
                      <path d="M50 4 90 27v46L50 96 10 73V27Z" stroke="#E51B23" strokeOpacity="0.18" strokeWidth="1" />
                      <path d="M50 14 81 32v36L50 86 19 68V32Z" fill="#FFF6D6" stroke="#FFC400" strokeOpacity="0.6" strokeWidth="1" />
                    </svg>
                    <ServiceGlyph glyph={offering.glyph} size={160} strokeWidth={1.4} className="relative text-brand" />
                  </div>
                </div>
              </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
