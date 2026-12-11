"use client";

import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";
import { cn } from "@/lib/utils";

interface LottieAnimationProps {
  animationData: object;
  className?: string;
  loop?: boolean;
  autoplay?: boolean;
  /** Receives the player once loaded — for scrubbing or play/pause control. */
  onReady?: (animation: AnimationItem) => void;
}

/**
 * Renders a Lottie animation with lottie-web's light SVG player, loaded on the
 * client only (it touches `document` at import time) and after hydration, so
 * it never weighs on first paint.
 */
export default function LottieAnimation({
  animationData,
  className,
  loop = true,
  autoplay = true,
  onReady,
}: LottieAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animation: AnimationItem | null = null;
    let cancelled = false;

    import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (cancelled) return;
      animation = lottie.loadAnimation({
        container,
        renderer: "svg",
        loop,
        autoplay,
        animationData,
        rendererSettings: { preserveAspectRatio: "xMidYMid meet", progressiveLoad: false },
      });
      animation.addEventListener("DOMLoaded", () => onReadyRef.current?.(animation!));
    });

    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, [animationData, loop, autoplay]);

  return <div ref={containerRef} aria-hidden="true" className={cn("[&>svg]:block", className)} />;
}
