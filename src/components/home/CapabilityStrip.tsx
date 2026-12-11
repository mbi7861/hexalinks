"use client";

import { useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useTransform } from "framer-motion";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { useScrollVelocity } from "@/hooks/useScrollVelocity";

/** Base drift in px/second when the page is still. */
const BASE_SPEED = 38;

function Item({ label }: { label: string }) {
  return (
    <span className="group/item flex items-center gap-5 px-5 md:gap-8 md:px-7">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rotate-45 bg-brand/70 transition-colors duration-500 group-hover/item:bg-brand-deep"
      />
      <span className="whitespace-nowrap text-[clamp(1.125rem,2.2vw,1.75rem)] font-medium tracking-[-0.025em] text-ink-dim transition-colors duration-500 group-hover/item:text-ink">
        {label}
      </span>
    </span>
  );
}

/**
 * Capability marquee.
 *
 * Driven per-frame rather than by a CSS loop, so it can react to the page:
 * scrolling speeds it up, scrolling *up* drags it backwards, and the whole
 * strip skews slightly with the velocity then settles. That coupling between
 * scroll input and continuous motion is what stops a marquee reading as
 * decoration bolted onto the page.
 *
 * Position wraps on the width of one copy of the list, so the seam is exact at
 * any speed — no snapping when the velocity changes.
 */
export default function CapabilityStrip({ capabilities }: { capabilities: string[] }) {
  const reduced = useReducedMotionSafe();
  const trackRef = useRef<HTMLDivElement>(null);
  const halfWidth = useRef(0);
  const offset = useRef(0);

  const x = useMotionValue(0);
  const skew = useMotionValue(0);
  const velocity = useScrollVelocity(!reduced);

  // Slight vertical squash as the skew increases — sells it as one material.
  const scaleY = useTransform(skew, (s) => 1 - Math.min(Math.abs(s) / 90, 0.05));

  useAnimationFrame((_, delta) => {
    if (reduced || !trackRef.current) return;

    if (halfWidth.current === 0) {
      halfWidth.current = trackRef.current.scrollWidth / 2;
      if (halfWidth.current === 0) return;
    }

    const v = velocity.current;
    const seconds = Math.min(delta, 50) / 1000;

    // Base drift plus a scroll-driven boost; scrolling up can reverse it.
    offset.current -= (BASE_SPEED + v * 900) * seconds;

    // Wrap in both directions so reversing never exposes a gap.
    if (offset.current <= -halfWidth.current) offset.current += halfWidth.current;
    if (offset.current > 0) offset.current -= halfWidth.current;

    x.set(offset.current);
    skew.set(Math.max(-9, Math.min(9, v * 9)));
  });

  return (
    <section
      aria-label="Capabilities"
      className="group relative border-y border-line bg-paper-2/50 py-8"
    >
      <div className="nx-edge-fade overflow-hidden motion-reduce:[mask-image:none] motion-reduce:[-webkit-mask-image:none]">
        <motion.div
          ref={trackRef}
          style={reduced ? undefined : { x, skewX: skew, scaleY }}
          className="flex w-max will-change-transform motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center"
        >
          {/* Two identical halves — the wrap distance is exactly one half. */}
          {[0, 1].map((half) => (
            <ul
              key={half}
              aria-hidden={half === 1}
              className={
                "flex items-center" +
                (half === 1
                  ? " motion-reduce:hidden"
                  : " motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-3")
              }
            >
              {capabilities.map((label) => (
                <li key={`${half}-${label}`}>
                  <Item label={label} />
                </li>
              ))}
            </ul>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
