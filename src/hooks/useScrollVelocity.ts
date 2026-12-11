"use client";

import { useEffect, useRef, useState } from "react";

export function useScrollVelocity(enabled = true): React.MutableRefObject<number> {
  const velocity = useRef(0);
  const lastY = useRef(0);
  const target = useRef(0);
  const [, force] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    void force;

    lastY.current = window.scrollY;
    let frame = 0;

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY.current;
      lastY.current = y;
      // Clamp so a trackpad fling doesn't send the effect off the rails.
      target.current = Math.max(-1, Math.min(1, delta / 45));
    };

    const loop = () => {
      // Ease toward the target, then decay to rest when scrolling stops.
      velocity.current += (target.current - velocity.current) * 0.12;
      target.current *= 0.9;
      frame = requestAnimationFrame(loop);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    frame = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  return velocity;
}
