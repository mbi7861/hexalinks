"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

type Direction = "up" | "down" | "left" | "right" | "none";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Seconds to wait before the reveal starts. */
  delay?: number;
  duration?: number;
  direction?: Direction;
  /** Travel distance in px. */
  distance?: number;
  /** Play on mount instead of when scrolled into view. */
  immediate?: boolean;
  as?: "div" | "section" | "li" | "span" | "article";
}

const offsets: Record<Direction, { x?: number; y?: number }> = {
  up: { y: 1 },
  down: { y: -1 },
  left: { x: -1 },
  right: { x: 1 },
  none: {},
};

/**
 * The standard scroll-entry wrapper. Collapses to a plain opacity fade when the
 * visitor prefers reduced motion.
 */
export default function Reveal({
  children,
  className,
  delay = 0,
  duration = 0.85,
  direction = "up",
  distance = 28,
  immediate = false,
  as = "div",
}: RevealProps) {
  const reduced = useReducedMotionSafe();
  const MotionTag = motion[as];

  const offset = offsets[direction];
  const hidden = reduced
    ? { opacity: 0 }
    : {
        opacity: 0,
        x: (offset.x ?? 0) * distance,
        y: (offset.y ?? 0) * distance,
      };

  const visible = reduced ? { opacity: 1 } : { opacity: 1, x: 0, y: 0 };

  const animationProps = immediate
    ? { animate: "visible" as const }
    : {
        whileInView: "visible" as const,
        viewport: { once: true, margin: "-12% 0px -12% 0px" },
      };

  return (
    <MotionTag
      data-reveal=""
      initial="hidden"
      variants={{ hidden, visible }}
      transition={{
        duration: reduced ? 0.3 : duration,
        ease: [0.16, 1, 0.3, 1],
        delay: reduced ? 0 : delay,
      }}
      className={cn(className)}
      {...animationProps}
    >
      {children}
    </MotionTag>
  );
}
