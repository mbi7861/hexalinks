"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

const LenisContext = createContext<Lenis | null>(null);

/** The Lenis instance, or null under reduced motion / before mount. */
export function useLenis() {
  return useContext(LenisContext);
}

/**
 * Smooth scroll for the whole site.
 *
 * Lenis moves the real document scroll position (no transformed wrapper), so
 * position: sticky, framer-motion's useScroll and native anchors keep working.
 * It is ticked by gsap.ticker and pushes every frame into ScrollTrigger, which
 * is what keeps pinned and scrubbed sections perfectly in step with the glide.
 *
 * Touch devices keep native scrolling (syncTouch off) and reduced-motion
 * visitors get no smoothing at all.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  // The admin panel scrolls natively (dense forms, nested scroll areas).
  const pathname = usePathname() ?? "/";
  const inAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  // Re-measure every ScrollTrigger when the document height changes after load
  // (late images, fonts, hot reloads) — otherwise start/end positions go stale.
  useEffect(() => {
    let lastHeight = document.documentElement.scrollHeight;
    let timer = 0;
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const height = document.documentElement.scrollHeight;
        if (Math.abs(height - lastHeight) < 2) return;
        ScrollTrigger.refresh();
        lastHeight = document.documentElement.scrollHeight;
      }, 250);
    });
    observer.observe(document.body);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (inAdmin || prefersReducedMotion()) return;

    const instance = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false,
      // Nested scrollers (menus, dialogs) opt out with data-lenis-prevent.
      allowNestedScroll: true,
    });

    instance.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    setLenis(instance);

    // Web fonts change line heights, which moves every trigger's start/end.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      setLenis(null);
    };
  }, [inAdmin]);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
