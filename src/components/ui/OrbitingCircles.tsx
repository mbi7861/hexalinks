"use client";

import { Children, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Items travelling around a circle — adapted from Magic UI's Orbiting Circles
 * (MIT, magicui.design). Each child sits at the stage centre and the `orbit`
 * keyframes (tailwind.config.ts) rotate it out to `radius`, counter-rotating so
 * the item itself stays upright. Place inside a `relative` square stage.
 */
export default function OrbitingCircles({
  children,
  radius,
  duration = 40,
  reverse = false,
  angleOffset = 0,
  itemSize = 48,
  paused = false,
  animate = true,
  path = true,
  className,
}: {
  children: ReactNode;
  /** Distance from the centre, in px. */
  radius: number;
  /** Seconds per revolution. */
  duration?: number;
  reverse?: boolean;
  /** Degrees added to every item's starting angle. */
  angleOffset?: number;
  itemSize?: number;
  paused?: boolean;
  /** false: items hold their starting positions (reduced motion). */
  animate?: boolean;
  path?: boolean;
  className?: string;
}) {
  const count = Children.count(children);

  return (
    <>
      {path && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          <circle cx="50%" cy="50%" r={radius} fill="none" className="stroke-ink/[0.12]" strokeWidth="1" strokeDasharray="2 7" strokeLinecap="round" />
        </svg>
      )}
      {Children.map(children, (child, index) => {
        const angle = (360 / Math.max(count, 1)) * index + angleOffset;
        const style = {
          "--duration": duration,
          "--radius": radius,
          "--angle": angle,
          width: itemSize,
          height: itemSize,
          marginLeft: -itemSize / 2,
          marginTop: -itemSize / 2,
          animationDirection: reverse ? "reverse" : undefined,
          animationPlayState: paused ? "paused" : undefined,
          transform: animate ? undefined : `rotate(${angle}deg) translateY(${radius}px) rotate(${-angle}deg)`,
        } as CSSProperties;

        return (
          <div className={cn("absolute left-1/2 top-1/2 transform-gpu", animate && "animate-orbit", className)} style={style}>
            {child}
          </div>
        );
      })}
    </>
  );
}
