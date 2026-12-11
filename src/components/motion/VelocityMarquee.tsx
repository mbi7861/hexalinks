"use client";

import { useRef } from "react";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface VelocityMarqueeProps {
  items: string[];
  /** Run right-to-left (default) or left-to-right. */
  reverse?: boolean;
  /** Seconds for one full loop at rest. */
  duration?: number;
  className?: string;
  itemClassName?: string;
}

/**
 * Infinite marquee driven by GSAP. Scroll velocity kicks it faster and skews
 * the row, then it eases back to its resting speed — the strip reacts to the
 * page instead of looping on its own.
 */
export default function VelocityMarquee({
  items,
  reverse = false,
  duration = 38,
  className,
  itemClassName,
}: VelocityMarqueeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const track = trackRef.current;
        const loop = gsap.fromTo(
          track,
          { xPercent: reverse ? -50 : 0 },
          { xPercent: reverse ? 0 : -50, duration, ease: "none", repeat: -1 }
        );

        const skewTo = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3.out" });
        const releaseSkew = gsap.delayedCall(0.18, () => skewTo(0)).pause();

        ScrollTrigger.create({
          trigger: rootRef.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            const velocity = self.getVelocity();
            const boost = gsap.utils.clamp(0, 7, Math.abs(velocity) / 350);
            skewTo(gsap.utils.clamp(-7, 7, velocity / -260));
            releaseSkew.restart(true);
            gsap.to(loop, {
              timeScale: 1 + boost,
              duration: 0.2,
              overwrite: true,
              onComplete: () => {
                gsap.to(loop, { timeScale: 1, duration: 1.4, ease: "power2.out" });
              },
            });
          },
        });
      });
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className={cn("nx-edge-fade overflow-hidden", className)}>
      <div ref={trackRef} className="flex w-max will-change-transform">
        {[0, 1].map((half) => (
          <ul key={half} aria-hidden={half === 1} className="flex shrink-0 items-center">
            {items.map((item) => (
              <li key={`${half}-${item}`} className="flex items-center gap-6 px-6 md:gap-10 md:px-10">
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rotate-45 bg-brand/70" />
                <span
                  className={cn(
                    "whitespace-nowrap text-[clamp(2rem,6vw,5.5rem)] font-medium leading-none tracking-[-0.04em] text-ink",
                    itemClassName
                  )}
                >
                  {item}
                </span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
