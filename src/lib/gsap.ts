"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

/**
 * GSAP, registered once for the whole app.
 *
 * Every scroll-driven animation goes through ScrollTrigger, and Lenis feeds it
 * (see SmoothScrollProvider) — so pinning, scrubbing and smooth scroll share one
 * clock: gsap.ticker.
 */
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, useGSAP);

  // The house curve, cubic-bezier(0.16, 1, 0.3, 1) — same as --ease-out-expo.
  CustomEase.create("nx.expo", "M0,0 C0.16,1 0.3,1 1,1");
  // Symmetric, for curtains and state changes.
  CustomEase.create("nx.quint", "M0,0 C0.83,0 0.17,1 1,1");

  gsap.defaults({ ease: "nx.expo", duration: 1 });

  // Mobile browsers resize the viewport as the address bar shows/hides;
  // refreshing every trigger on that causes visible jumps.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

/** Media queries used with gsap.matchMedia(). */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
  desktop: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
  mobileOrReduced: "(max-width: 1023px), (prefers-reduced-motion: reduce)",
} as const;

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(MQ.reduced).matches;
}

export { gsap, ScrollTrigger, SplitText, useGSAP };
