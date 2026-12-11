"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { LiquidSurfaceScene, LiquidTheme } from "@/components/experience/webgl/LiquidSurfaceScene";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

interface UseLiquidSurfaceOptions {
  /** Element the canvas covers; pointer and size are measured against it. */
  containerRef: RefObject<HTMLElement>;
  canvasRef: RefObject<HTMLCanvasElement>;
  theme: LiquidTheme;
  /** Optional DOM placeholder whose box and font the liquid wordmark copies. */
  wordmarkRef?: RefObject<HTMLElement>;
  wordmarkText?: string;
}

/**
 * Mounts a LiquidSurfaceScene on a canvas (once it's near the viewport) and keeps it in sync with the page:
 * size, fonts, pointer, visibility, and the wordmark's rise-in (computed from
 * its real on-screen position every frame, so it can't get stuck).
 *
 * Returns true once WebGL is running — callers hide their static fallback then.
 */
export function useLiquidSurface({
  containerRef,
  canvasRef,
  theme,
  wordmarkRef,
  wordmarkText,
}: UseLiquidSurfaceOptions): boolean {
  const [ready, setReady] = useState(false);
  const sceneRef = useRef<LiquidSurfaceScene | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reduced = prefersReducedMotion();
    let disposed = false;
    let scene: LiquidSurfaceScene | null = null;
    const cleanups: (() => void)[] = [];

    let lastLayout = "";
    const measure = () => {
      if (!scene) return;
      const surface = container.getBoundingClientRect();
      const mark = wordmarkRef?.current;
      const markBox = mark?.getBoundingClientRect();

      // Redrawing the wordmark texture is the expensive part — only on real change.
      const key = [surface.width, surface.height, markBox?.width, markBox?.height, markBox && markBox.top - surface.top].join();
      if (key === lastLayout) return;
      lastLayout = key;

      const style = mark ? window.getComputedStyle(mark) : null;
      scene.layout({
        width: surface.width,
        height: surface.height,
        wordmark:
          mark && markBox && style && wordmarkText
            ? {
                box: {
                  x: markBox.left - surface.left,
                  y: markBox.top - surface.top,
                  width: markBox.width,
                  height: markBox.height,
                },
                font: {
                  text: wordmarkText,
                  family: style.fontFamily,
                  weight: style.fontWeight,
                  size: parseFloat(style.fontSize),
                  letterSpacing: parseFloat(style.letterSpacing) || 0,
                },
              }
            : null,
      });
      if (reduced) scene.render(0);
    };

    const start = () =>
      Promise.all([import("@/components/experience/webgl/LiquidSurfaceScene"), document.fonts?.ready])
        .then(([{ LiquidSurfaceScene }]) => {
          if (disposed) return;
          try {
            scene = new LiquidSurfaceScene(canvas, { reduced, theme });
          } catch {
            return; // No WebGL — the caller's static fallback stays.
          }
          sceneRef.current = scene;
          const s = scene;
          measure();
          setReady(true);

          const resizeObserver = new ResizeObserver(() => {
            lastLayout = "";
            measure();
          });
          resizeObserver.observe(container);

          let visible = false;
          const intersection = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) measure();
          });
          intersection.observe(container);

          const handlePointer = (event: PointerEvent) => {
            const box = container.getBoundingClientRect();
            const inside =
              event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
            s.setPointer(inside ? event.clientX - box.left : null, event.clientY - box.top);
          };
          window.addEventListener("pointermove", handlePointer, { passive: true });

          cleanups.push(() => {
            resizeObserver.disconnect();
            intersection.disconnect();
            window.removeEventListener("pointermove", handlePointer);
          });

          if (!reduced) {
            const revealEase = gsap.parseEase("power2.out");
            const tick = (time: number) => {
              if (!visible || document.hidden) return;
              const mark = wordmarkRef?.current;
              if (mark) {
                // 0 as the wordmark's top enters the viewport, 1 once it's fully in view.
                const box = mark.getBoundingClientRect();
                const progress = (window.innerHeight - box.top) / Math.max(box.height, 1);
                s.setReveal(revealEase(gsap.utils.clamp(0, 1, progress)));
              } else {
                s.setReveal(1);
              }
              s.render(time);
            };
            gsap.ticker.add(tick);
            cleanups.push(() => gsap.ticker.remove(tick));
          }
        })
        .catch(() => {});

    // three.js is only downloaded once the surface is within a screen of scrolling into view: the
    // footer sits at the bottom of every page, and most visits never reach it.
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        start();
      },
      { rootMargin: "100% 0px" }
    );
    nearby.observe(container);
    cleanups.push(() => nearby.disconnect());

    return () => {
      disposed = true;
      cleanups.forEach((cleanup) => cleanup());
      scene?.dispose();
      sceneRef.current = null;
    };
    // Refs are stable; theme/text are fixed per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return ready;
}
