"use client";

import { useRef, type ReactNode } from "react";
import SplitHeadline from "@/components/motion/SplitHeadline";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface SectionIntroProps {
  id: string;
  eyebrow: string;
  lines: ReactNode[];
  description?: ReactNode;
  aside?: ReactNode;
  className?: string;
}

/** Section opener for the GSAP pages — same layout as the home SectionHeader. */
export default function SectionIntro({ id, eyebrow, lines, description, aside, className }: SectionIntroProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.from("[data-intro-fade]", {
          opacity: 0,
          y: 24,
          duration: 1,
          stagger: 0.1,
          scrollTrigger: { trigger: ref.current, start: "top 82%", once: true },
        });
        gsap.from("[data-intro-rule]", {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.2,
          scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
        });
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={cn("grid gap-8 lg:grid-cols-12 lg:gap-12", className)}>
      <div className="lg:col-span-7">
        <p data-intro-fade className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
          <span data-intro-rule aria-hidden="true" className="h-px w-8 bg-line-strong" />
          {eyebrow}
        </p>
        <SplitHeadline as="h2" id={id} by="words" lines={lines} className="mt-6 text-display-sm text-ink" />
      </div>

      {(description || aside) && (
        <div className="flex flex-col justify-end gap-6 lg:col-span-5">
          {description && (
            <div data-intro-fade className="max-w-[46ch] text-[1.0625rem] leading-[1.6] text-ink-dim">
              {description}
            </div>
          )}
          {aside && <div data-intro-fade>{aside}</div>}
        </div>
      )}
    </div>
  );
}
