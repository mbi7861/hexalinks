"use client";

import { useRef } from "react";
import { COMPANY } from "@/data/site";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/**
 * "Innovate, Empower, Deliver" as a pinned sequence: the section holds while
 * each word rises into the centre, owns the frame, then lifts away for the
 * next, with a rail counting through all three.
 */
export default function PositioningSequence() {
  const rootRef = useRef<HTMLElement>(null);
  const words = COMPANY.positioning.split(",").map((word) => word.trim());

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        const root = rootRef.current;
        if (!root) return;
        const items = gsap.utils.toArray<HTMLElement>("[data-word]");
        const ticks = gsap.utils.toArray<HTMLElement>("[data-word-tick]");

        gsap.set(items, { yPercent: 60, opacity: 0, scale: 0.86, filter: "blur(10px)" });

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: root.querySelector("[data-positioning-pin]"),
            pin: true,
            start: "top top",
            end: () => `+=${window.innerHeight * (items.length + 0.4)}`,
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        });

        items.forEach((item, i) => {
          const at = i * 1.2;
          timeline
            .to(item, { yPercent: 0, opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.6, ease: "power2.out" }, at)
            .to(ticks[i], { scaleX: 1, duration: 0.6, ease: "none" }, at);
          if (i < items.length - 1) {
            timeline.to(
              item,
              { yPercent: -60, opacity: 0, scale: 1.08, filter: "blur(10px)", duration: 0.6, ease: "power2.in" },
              at + 0.9
            );
          }
        });
        timeline.to({}, { duration: 0.4 });
      });
    },
    { scope: rootRef }
  );

  return (
    <section ref={rootRef} className="relative" aria-labelledby="positioning-heading">
      <div
        data-positioning-pin
        className="relative flex flex-col items-center justify-center overflow-hidden py-section motion-safe:min-h-screen"
      >
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />

        <h2 id="positioning-heading" className="text-eyebrow uppercase text-ink-faint">
          What we stand for
        </h2>

        {/* Stacked in one grid cell on motion; a readable list otherwise. */}
        <ul className="mt-10 grid w-full place-items-center gap-4 px-gutter motion-safe:mt-6 motion-safe:gap-0">
          {words.map((word) => (
            <li
              key={word}
              data-word
              className="text-center text-[clamp(3.5rem,14vw,13rem)] font-medium leading-[0.9] tracking-[-0.06em] motion-safe:[grid-area:1/1]"
            >
              <span className="nx-gradient-text">{word}.</span>
            </li>
          ))}
        </ul>

        <div aria-hidden="true" className="mt-12 hidden gap-3 motion-safe:flex">
          {words.map((word, i) => (
            <div key={word} className="w-24">
              <div className="h-px w-full bg-line">
                <div data-word-tick className="h-full origin-left scale-x-0 bg-brand-deep" />
              </div>
              <p className="mt-2 text-[0.6875rem] uppercase tracking-[0.14em] text-ink-faint">
                {String(i + 1).padStart(2, "0")}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
