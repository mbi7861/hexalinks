"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap, MQ, ScrollTrigger, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { formationForPath, ROUTE_FORMATIONS } from "@/components/experience/webgl/formations";
import type { BrandScene } from "@/components/experience/webgl/BrandScene";
import { cn } from "@/lib/utils";

/** Routes built on the brand surface. Everything else keeps its own background. */
const BRAND_ROUTES = new Set(Object.keys(ROUTE_FORMATIONS));

/**
 * Site-wide backdrop, mounted once in the root layout so it survives
 * navigation.
 *
 * Layers, bottom to top:
 *  1. White paper and a blueprint grid that parallaxes against the scroll (GSAP).
 *  2. A three.js canvas: a living aurora wash in the brand blues, and a
 *     particle system that re-forms into each page's shape — sphere on
 *     Services, a wave surface on Work, a helix on About, a ring on Contact,
 *     loose dust on Home — and disperses as you scroll out of the hero.
 *  3. Film grain.
 *
 * The canvas is only loaded the first time a brand route is shown, once the
 * browser is idle (never on /blog or /portfolio, where it stays hidden), and
 * then kept for later navigation. It renders on gsap.ticker (the same
 * clock as Lenis and ScrollTrigger), paused when the tab is hidden, and drawn
 * once and frozen for reduced-motion visitors. If WebGL is unavailable, the
 * static CSS washes below stand in.
 */
export default function PageBackdrop() {
  const pathname = usePathname() ?? "/";
  const active = BRAND_ROUTES.has(pathname);

  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<BrandScene | null>(null);
  const activeRef = useRef(active);
  const pathRef = useRef(pathname);
  const [fallback, setFallback] = useState(false);
  // Becomes true on the first brand route and stays true, so the scene is built once.
  const [wanted, setWanted] = useState(active);

  activeRef.current = active;
  pathRef.current = pathname;

  useEffect(() => {
    if (active) setWanted(true);
  }, [active]);

  // ---- WebGL lifecycle (once, when first wanted) ----
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !wanted) return;

    const reduced = prefersReducedMotion();
    let scene: BrandScene | null = null;
    let disposed = false;
    const cleanups: (() => void)[] = [];

    // Wait for an idle moment so the scene never competes with the page's first paint and hydration.
    // No timeout: forcing it on a busy main thread made multi-second long tasks during load on slow phones.
    const idle = (callback: () => void) => {
      if (typeof window.requestIdleCallback === "function") {
        const handle = window.requestIdleCallback(callback);
        cleanups.push(() => window.cancelIdleCallback(handle));
      } else {
        // Safari has no requestIdleCallback.
        const handle = setTimeout(callback, 600);
        cleanups.push(() => clearTimeout(handle));
      }
    };

    idle(() => {
      if (disposed) return;
      import("@/components/experience/webgl/BrandScene")
        .then(({ BrandScene }) => {
          if (disposed) return;
          try {
            scene = new BrandScene(canvas, { reduced });
          } catch {
            setFallback(true);
            return;
          }
          sceneRef.current = scene;

          const s = scene;
          s.resize(window.innerWidth, window.innerHeight);
          s.setMaxScroll(ScrollTrigger.maxScroll(window));
          s.setScroll(window.scrollY);
          s.setFormation(formationForPath(pathRef.current), gsap.ticker.time);

          const handleResize = () => {
            s.resize(window.innerWidth, window.innerHeight);
            if (reduced) s.render(0);
          };
          const handleScroll = () => {
            s.setScroll(window.scrollY);
            if (reduced) s.render(0);
          };
          const handlePointer = (event: PointerEvent) => {
            if (event.pointerType === "mouse") s.setPointer(event.clientX, event.clientY);
          };
          const handleRefresh = () => s.setMaxScroll(ScrollTrigger.maxScroll(window));
          const handleLost = (event: Event) => {
            event.preventDefault();
            setFallback(true);
          };

          window.addEventListener("resize", handleResize);
          window.addEventListener("scroll", handleScroll, { passive: true });
          window.addEventListener("pointermove", handlePointer, { passive: true });
          ScrollTrigger.addEventListener("refresh", handleRefresh);
          canvas.addEventListener("webglcontextlost", handleLost);

          cleanups.push(() => {
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("scroll", handleScroll);
            window.removeEventListener("pointermove", handlePointer);
            ScrollTrigger.removeEventListener("refresh", handleRefresh);
            canvas.removeEventListener("webglcontextlost", handleLost);
          });

          if (reduced) {
            s.render(0);
          } else {
            const tick = (time: number) => {
              if (!document.hidden && activeRef.current) s.render(time);
            };
            gsap.ticker.add(tick);
            cleanups.push(() => gsap.ticker.remove(tick));
          }

          gsap.to(canvas, { opacity: 1, duration: reduced ? 0 : 1.8, ease: "power2.out", delay: 0.1 });
        })
        .catch(() => setFallback(true));
    });

    return () => {
      disposed = true;
      cleanups.forEach((cleanup) => cleanup());
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [wanted]);

  // ---- Route → formation ----
  useEffect(() => {
    sceneRef.current?.setFormation(formationForPath(pathname), gsap.ticker.time);
  }, [pathname]);

  // ---- Grid parallax ----
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo(
          gridRef.current,
          { yPercent: 0 },
          { yPercent: -11, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 1.2 } }
        );
      });
    },
    { dependencies: [pathname], revertOnUpdate: true }
  );

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-white transition-opacity duration-700",
        active ? "opacity-100" : "opacity-0"
      )}
    >
      <div ref={gridRef} className="nx-grid-lines absolute inset-x-0 -top-[4%] h-[128%] opacity-70" />

      {fallback && (
        <>
          <div
            className="absolute -left-[22%] top-[4%] h-[46rem] w-[46rem] animate-drift-a rounded-full blur-[130px]"
            style={{ background: "radial-gradient(circle, rgba(229,27,35,0.08) 0%, transparent 68%)" }}
          />
          <div
            className="absolute -right-[18%] top-[46%] hidden h-[40rem] w-[40rem] animate-drift-b rounded-full blur-[130px] md:block"
            style={{ background: "radial-gradient(circle, rgba(255,196,0,0.10) 0%, transparent 70%)" }}
          />
        </>
      )}

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-0" />

      <div className="nx-noise absolute inset-0" />
    </div>
  );
}
