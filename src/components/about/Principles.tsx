"use client";

import { useRef } from "react";
import SplitHeadline from "@/components/motion/SplitHeadline";
/** A habit ready to render (text already resolved from its source). */
export interface PrincipleView {
  title: string;
  body: string;
}
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Principles with a sticky index. The left column holds a large rolling
 * number; as each principle crosses the middle of the viewport it becomes the
 * active one — full strength, rule drawn — and the number rolls to match.
 */
export default function Principles({ eyebrow, lines, items }: { eyebrow: string; lines: string[]; items: PrincipleView[] }) {
  const principles = items.map((item, i) => ({ ...item, index: String(i + 1).padStart(2, "0") }));
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        const items = gsap.utils.toArray<HTMLElement>("[data-principle]");
        const reel = rootRef.current?.querySelector<HTMLElement>("[data-principle-reel]");

        const activate = (index: number) => {
          items.forEach((item, i) => {
            const on = i === index;
            gsap.to(item, { opacity: on ? 1 : 0.28, duration: 0.6, ease: "power2.out", overwrite: "auto" });
            gsap.to(item.querySelector("[data-principle-rule]"), {
              scaleX: on ? 1 : 0,
              duration: 0.9,
              ease: "nx.expo",
              overwrite: "auto",
            });
          });
          if (reel) gsap.to(reel, { yPercent: (-100 / items.length) * index, duration: 0.9, ease: "nx.expo", overwrite: "auto" });
        };

        gsap.set(items, { opacity: 0.28 });
        items.forEach((item, i) => {
          ScrollTrigger.create({
            trigger: item,
            start: "top 55%",
            end: "bottom 55%",
            onToggle: (self) => self.isActive && activate(i),
          });
        });
        activate(0);
      });
    },
    { scope: rootRef, dependencies: [items.length], revertOnUpdate: true }
  );

  return (
    <section ref={rootRef} className="relative py-section" aria-labelledby="principles-heading">
      <div className="mx-auto grid max-w-shell gap-12 px-gutter lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
              <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
              {eyebrow}
            </p>
            <SplitHeadline
              as="h2"
              id="principles-heading"
              by="words"
              lines={lines}
              className="mt-6 text-display-sm text-ink"
            />

            <div aria-hidden="true" className="mt-12 hidden h-[clamp(6rem,11vw,10rem)] overflow-hidden lg:block">
              <div data-principle-reel className="will-change-transform">
                {principles.map((principle) => (
                  <span
                    key={principle.index}
                    className="block h-[clamp(6rem,11vw,10rem)] bg-gradient-to-b from-brand to-brand/10 bg-clip-text text-[clamp(6rem,11vw,10rem)] font-medium leading-none tracking-[-0.07em] text-transparent"
                  >
                    {principle.index}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <ol className="lg:col-span-7">
          {principles.map((principle) => (
            <li key={principle.index} data-principle className="relative border-t border-line py-10 md:py-14">
              <span
                data-principle-rule
                aria-hidden="true"
                className="absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-brand-sweep"
              />
              <span className="text-eyebrow tabular-nums text-brand lg:hidden">{principle.index}</span>
              <h3 className="mt-3 text-[clamp(1.75rem,3.2vw,2.75rem)] font-medium leading-[1.05] tracking-[-0.035em] text-ink lg:mt-0">
                {principle.title}
              </h3>
              <p className="mt-5 max-w-[50ch] text-lead text-ink-dim">{principle.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
