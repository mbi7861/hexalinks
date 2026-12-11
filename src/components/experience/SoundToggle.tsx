"use client";

import { useEffect, useMemo, useRef } from "react";
import type { AnimationItem } from "lottie-web";
import LottieAnimation from "./LottieAnimation";
import { soundBarsAnimation } from "@/lib/lottie";
import { useSound } from "@/providers/SoundProvider";
import { cn } from "@/lib/utils";

/** Navbar sound switch: equaliser bars (Lottie) that dance while sound is on. */
export default function SoundToggle({ className }: { className?: string }) {
  const { enabled, toggle } = useSound();
  const animation = useRef<AnimationItem | null>(null);
  const data = useMemo(() => soundBarsAnimation(), []);

  useEffect(() => {
    const player = animation.current;
    if (!player) return;
    if (enabled) player.play();
    else player.goToAndStop(0, true);
  }, [enabled]);

  return (
    <button
      type="button"
      onClick={toggle}
      data-sound-toggle
      aria-pressed={enabled}
      aria-label={enabled ? "Turn sound off" : "Turn sound on"}
      title={enabled ? "Sound on" : "Sound off"}
      className={cn(
        "group relative flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink transition-colors duration-300 hover:border-line-strong",
        className
      )}
    >
      <LottieAnimation
        animationData={data}
        autoplay={false}
        className={cn(
          "h-6 w-6 transition-opacity duration-500",
          enabled ? "opacity-100" : "opacity-50 group-hover:opacity-80"
        )}
        onReady={(player) => {
          animation.current = player;
          if (enabled) player.play();
          else player.goToAndStop(0, true);
        }}
      />
      {/* Slash while muted, so "off" is unmistakable at a glance. */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 h-px w-6 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-ink transition-transform duration-500 ease-out-expo",
          enabled ? "scale-x-0" : "scale-x-100"
        )}
      />
    </button>
  );
}
