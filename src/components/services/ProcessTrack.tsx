"use client";

import { useRef } from "react";
import SplitHeadline from "@/components/motion/SplitHeadline";
import { stageNumber, type ProcessStage } from "@/data/process";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/**
 * The delivery process as a horizontal track.
 *
 * Desktop: the section pins and vertical scroll drives the stages sideways,
 * with a progress rail, a live "02 / 05" counter, and each stage sharpening
 * into focus as it reaches the centre (containerAnimation triggers).
 * Mobile / reduced motion: a vertical list.
 */
export default function ProcessTrack({
  stages,
  eyebrow,
  headline,
}: {
  stages: ProcessStage[];
  /** Shared with the home "How we work" section (admin: How we work). */
  eyebrow: string;
  headline: string[];
}) {
  const rootRef = useRef<HTMLElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const total = stages.length;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MQ.desktop, () => {
        const pin = rootRef.current?.querySelector<HTMLElement>("[data-process-pin]");
        const track = rootRef.current?.querySelector<HTMLElement>("[data-process-track]");
        const bar = rootRef.current?.querySelector<HTMLElement>("[data-process-bar]");
        if (!pin || !track || !bar) return;

        const distance = () => Math.max(track.scrollWidth - window.innerWidth, 0);
        const setBar = gsap.quickSetter(bar, "scaleX");

        const slide = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            pin: true,
            start: "top top",
            end: () => `+=${distance()}`,
            scrub: 1,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              setBar(self.progress);
              const current = Math.min(total, Math.floor(self.progress * total) + 1);
              if (counterRef.current) counterRef.current.textContent = String(current).padStart(2, "0");
            },
          },
        });

        gsap.utils.toArray<HTMLElement>("[data-stage]").forEach((stage) => {
          gsap.fromTo(
            stage,
            { opacity: 0.3, scale: 0.94 },
            {
              opacity: 1,
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: stage,
                containerAnimation: slide,
                start: "left 95%",
                end: "left 55%",
                scrub: true,
              },
            }
          );
          gsap.fromTo(
            stage.querySelector("[data-stage-number]"),
            { xPercent: 40 },
            {
              xPercent: -10,
              ease: "none",
              scrollTrigger: { trigger: stage, containerAnimation: slide, start: "left right", end: "right left", scrub: true },
            }
          );
        });
      });

      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>("[data-stage]").forEach((stage) => {
          gsap.from(stage, { opacity: 0, y: 40, duration: 1, scrollTrigger: { trigger: stage, start: "top 85%", once: true } });
        });
      });
    },
    { scope: rootRef }
  );

  return (
    <section ref={rootRef} id="process" className="relative scroll-mt-24" aria-labelledby="process-heading">
      <div data-process-pin className="relative flex flex-col justify-center py-section lg:h-screen lg:overflow-hidden lg:py-0">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />

        <div className="flex flex-col gap-8 px-gutter lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
              <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
              {eyebrow}
            </p>
            <SplitHeadline
              as="h2"
              id="process-heading"
              by="words"
              lines={headline.filter((line) => line.trim())}
              className="mt-6 text-display-sm text-ink"
            />
          </div>

          <div className="hidden w-72 lg:block" aria-hidden="true">
            <div className="flex items-baseline justify-between text-ink-faint">
              <span className="text-eyebrow uppercase">Stage</span>
              <span className="text-[1.125rem] tabular-nums text-ink">
                <span ref={counterRef}>01</span>
                <span className="text-ink-faint"> / {String(total).padStart(2, "0")}</span>
              </span>
            </div>
            <div className="mt-3 h-px w-full bg-line">
              <div data-process-bar className="h-full origin-left scale-x-0 bg-brand-sweep" />
            </div>
          </div>
        </div>

        <ol
          data-process-track
          className="mt-14 flex flex-col gap-4 px-gutter will-change-transform lg:mt-16 lg:w-max lg:flex-row lg:gap-6 lg:pr-[24vw]"
        >
          {stages.map((stage, i) => (
            <li key={i} data-stage className="shrink-0 lg:w-[33rem]">
              <div className="nx-card flex h-full flex-col overflow-hidden bg-white p-8 md:p-10 lg:min-h-[26rem]">
              <div className="flex items-start justify-between gap-6">
                <h3 className="text-[1.75rem] font-medium tracking-[-0.03em] text-ink md:text-[2.25rem]">
                  {stage.title}
                </h3>
                <span
                  data-stage-number
                  aria-hidden="true"
                  className="block bg-gradient-to-b from-brand/45 to-brand/5 bg-clip-text text-[clamp(4rem,7vw,6.5rem)] font-medium leading-[0.8] tracking-[-0.06em] text-transparent"
                >
                  {stageNumber(i)}
                </span>
              </div>

              <p className="mt-6 max-w-[42ch] text-[1rem] leading-[1.65] text-ink-dim">{stage.description}</p>

              <ul className="mt-auto flex flex-wrap gap-2 pt-8">
                {stage.deliverables.map((deliverable) => (
                  <li key={deliverable} className="rounded-full border border-line px-3 py-1.5 text-[0.75rem] text-ink-dim">
                    {deliverable}
                  </li>
                ))}
              </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
