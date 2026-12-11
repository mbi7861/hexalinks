"use client";

import { useRef } from "react";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

interface CountUpProps {
  value: number;
  from?: number;
  className?: string;
  /** Pad with leading zeros to this many digits. */
  pad?: number;
}

const format = (n: number, pad: number) => String(Math.round(n)).padStart(pad, "0");

/** Counts up to `value` when scrolled into view. Server-renders the final number. */
export default function CountUp({ value, from = 0, className, pad = 0 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = ref.current;
        if (!el) return;
        const counter = { n: from };
        el.textContent = format(from, pad);
        gsap.to(counter, {
          n: value,
          duration: 1.8,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = format(counter.n, pad);
          },
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
        });
        return () => {
          el.textContent = format(value, pad);
        };
      });
    },
    { scope: ref }
  );

  return (
    <span ref={ref} className={className}>
      {format(value, pad)}
    </span>
  );
}
