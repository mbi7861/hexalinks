"use client";

import { useRef, type ReactNode } from "react";
import SplitHeadline from "@/components/motion/SplitHeadline";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/** Admin page title block: eyebrow, split-letter heading, description, actions. */
export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-header-fade]", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div>
        <p data-header-fade className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
          <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
          {eyebrow}
        </p>
        <SplitHeadline as="h1" immediate delay={0.05} lines={[title]} className="mt-4 text-display-sm text-ink" />
        {description && (
          <div data-header-fade className="mt-3 max-w-[60ch] text-[0.9375rem] leading-[1.6] text-ink-dim">
            {description}
          </div>
        )}
      </div>
      {actions && (
        <div data-header-fade className="flex flex-wrap items-center gap-2.5">
          {actions}
        </div>
      )}
    </div>
  );
}
