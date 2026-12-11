"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import AnimatedHeadline from "@/components/motion/AnimatedHeadline";
import Reveal from "@/components/motion/Reveal";
import { stageNumber, type ProcessSectionContent } from "@/data/process";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

/**
 * From idea to shipped product.
 *
 * Desktop: the title column sticks while the stages scroll past, and a progress
 * rail fills alongside them. Mobile: a plain vertical sequence — no sticky, no
 * scroll-linked maths, so it stays smooth on touch.
 * Content comes from the admin panel (or the defaults in src/data/process.ts).
 */
export default function Process({ content }: { content: ProcessSectionContent }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionSafe();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 65%", "end 85%"],
  });
  const railScale = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });
  const railOpacity = useTransform(scrollYProgress, [0, 0.04], [0, 1]);

  return (
    <section className="relative py-section" aria-labelledby="process-heading">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/35" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-px bg-line" />

      <div className="mx-auto max-w-shell px-gutter">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* ---------- Sticky title column ---------- */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <Reveal>
                <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
                  <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
                  {content.eyebrow}
                </p>
              </Reveal>

              <AnimatedHeadline
                as="h2"
                id="process-heading"
                lines={content.headline.filter((line) => line.trim())}
                className="mt-6 text-display-sm text-ink"
              />

              <Reveal delay={0.1}>
                <p className="mt-6 max-w-[42ch] text-[1.0625rem] leading-[1.6] text-ink-dim">
                  {content.description}
                </p>
              </Reveal>

              <Reveal delay={0.15}>
                <Link href={content.ctaHref} className="nx-cta nx-cta--outline mt-8">
                  <span>{content.ctaLabel}</span>
                  <span className="nx-arrow" aria-hidden="true">↗</span>
                </Link>
              </Reveal>
            </div>
          </div>

          {/* ---------- Stages ---------- */}
          <div ref={containerRef} className="relative lg:col-span-7">
            {/* Progress rail — desktop only, purely decorative. */}
            <div
              aria-hidden="true"
              className="absolute left-0 top-0 hidden h-full w-px bg-line lg:block"
            >
              <motion.span
                className="absolute inset-x-0 top-0 h-full origin-top bg-brand-sweep"
                style={
                  reduced
                    ? { transform: "scaleY(1)" }
                    : { scaleY: railScale, opacity: railOpacity }
                }
              />
            </div>

            <ol className="lg:pl-10">
              {content.stages.map((stage, i) => (
                <li key={i}>
                  <Reveal delay={0.04 * i}>
                    <div className="group border-b border-line py-8 md:py-10">
                      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
                        <span className="text-[0.8125rem] font-medium tabular-nums text-brand">
                          {stageNumber(i)}
                        </span>
                        <h3 className="text-[1.5rem] font-medium tracking-[-0.03em] text-ink md:text-[1.875rem]">
                          {stage.title}
                        </h3>
                      </div>

                      <p className="mt-4 max-w-[54ch] text-[1rem] leading-[1.65] text-ink-dim">
                        {stage.description}
                      </p>

                      <ul className="mt-5 flex flex-wrap gap-2">
                        {stage.deliverables.map((deliverable) => (
                          <li
                            key={deliverable}
                            className="rounded-full border border-line px-3 py-1.5 text-[0.75rem] text-ink-dim transition-colors duration-500 group-hover:border-line-strong group-hover:text-ink"
                          >
                            {deliverable}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
