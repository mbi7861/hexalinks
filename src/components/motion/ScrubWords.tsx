"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, MQ, SplitText, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface ScrubWordsProps {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}

/**
 * Long-form statement whose words light up one by one, tied directly to the
 * scroll position (scrubbed, not timed) — read it at your own pace.
 */
export default function ScrubWords({ children, as: Tag = "p", className }: ScrubWordsProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const split = SplitText.create(ref.current, { type: "words", aria: "auto" });
        gsap.fromTo(
          split.words,
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.12,
            scrollTrigger: { trigger: ref.current, start: "top 80%", end: "bottom 45%", scrub: 0.6 },
          }
        );
        return () => split.revert();
      });
    },
    { scope: ref }
  );

  return (
    <Tag ref={ref} className={cn(className)}>
      {children}
    </Tag>
  );
}
