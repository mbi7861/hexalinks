"use client";

import { motion } from "framer-motion";
import Reveal from "@/components/motion/Reveal";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import SectionHeader from "./SectionHeader";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import type { AiSectionContent } from "@/data/ai-section";

/** Content comes from the admin panel (or the built-in defaults) — see src/data/ai-section.ts. */
export default function AiSection({ content }: { content: AiSectionContent }) {
  const reduced = useReducedMotionSafe();
  const lines = content.headline.filter((line) => line.trim());

  return (
    <section id="ai" className="relative py-section" aria-labelledby="ai-heading">
      <div className="mx-auto max-w-shell px-gutter">
        <SectionHeader
          id="ai-heading"
          eyebrow={content.eyebrow}
          lines={lines}
          description={content.description}
        />

        <div className="mt-16 grid gap-10 lg:grid-cols-12 lg:gap-14">
          {/* ---------- Pipeline visual ---------- */}
          <Reveal className="lg:col-span-5" direction="left">
            <div className="nx-card relative overflow-hidden p-6 md:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-[70px]"
                style={{ background: "radial-gradient(circle, #E51B23 0%, transparent 68%)" }}
              />

              <p className="relative text-eyebrow uppercase text-ink-faint">
                {content.workflowLabel}
              </p>

              <ol className="relative mt-7 space-y-3">
                {content.steps.map((stage, i) => (
                  <li key={i} className="relative">
                    <motion.div
                      data-reveal=""
                      initial={reduced ? { opacity: 0 } : { opacity: 0, x: -14 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: "-15% 0px" }}
                      transition={{
                        duration: reduced ? 0.3 : 0.7,
                        ease: [0.16, 1, 0.3, 1],
                        delay: reduced ? 0 : i * 0.12,
                      }}
                      className="flex items-center gap-4 rounded-xl border border-line bg-white px-4 py-3.5"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line-strong text-[0.6875rem] tabular-nums text-ink-dim">
                        {i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[0.9375rem] font-medium text-ink">
                          {stage.title}
                        </span>
                        {stage.details.length > 0 && (
                          <span className="mt-0.5 block truncate text-[0.75rem] text-ink-faint">
                            {stage.details.join(" · ")}
                          </span>
                        )}
                      </span>
                    </motion.div>

                    {i < content.steps.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="relative left-[1.9rem] block h-3 w-px overflow-hidden bg-line-strong"
                      >
                        {!reduced && (
                          <span
                            className="absolute inset-x-0 top-0 h-2 animate-scan bg-brand"
                            style={{ animationDelay: `${i * 0.5}s` }}
                          />
                        )}
                      </span>
                    )}
                  </li>
                ))}
              </ol>

              {content.footnote && (
                <p className="relative mt-7 border-t border-line pt-5 text-[0.8125rem] leading-[1.6] text-ink-faint">
                  {content.footnote}
                </p>
              )}
            </div>
          </Reveal>

          {/* ---------- Applications ---------- */}
          <Stagger step={0.09} className="lg:col-span-7">
            <ul className="divide-y divide-line border-y border-line">
              {content.points.map((item, i) => (
                <StaggerItem as="li" key={i} className="group py-6 md:py-7">
                  <div className="flex gap-5 md:gap-8">
                    <span className="pt-1 text-eyebrow tabular-nums text-ink-faint transition-colors duration-500 group-hover:text-brand">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[1.125rem] font-medium tracking-[-0.02em] text-ink md:text-[1.25rem]">
                        {item.title}
                      </h3>
                      <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-[1.6] text-ink-dim">
                        {item.body}
                      </p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </ul>
          </Stagger>
        </div>
      </div>
    </section>
  );
}
