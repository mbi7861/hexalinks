"use client";

import { ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

interface StaggerProps {
  children: ReactNode;
  className?: string;
  /** Gap between each child's entry, in seconds. */
  step?: number;
  delay?: number;
  immediate?: boolean;
  as?: "div" | "ul" | "ol" | "section";
}

/**
 * Parent that sequences its `StaggerItem` children. Keeping the sequencing in
 * one place is what stops sections from animating everything at once.
 */
export function Stagger({
  children,
  className,
  step = 0.08,
  delay = 0,
  immediate = false,
  as = "div",
}: StaggerProps) {
  const reduced = useReducedMotionSafe();
  const MotionTag = motion[as];

  const container: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reduced ? 0 : step,
        delayChildren: reduced ? 0 : delay,
      },
    },
  };

  const animationProps = immediate
    ? { animate: "visible" as const }
    : {
        whileInView: "visible" as const,
        viewport: { once: true, margin: "-10% 0px -10% 0px" },
      };

  return (
    <MotionTag
      initial="hidden"
      variants={container}
      className={cn(className)}
      {...animationProps}
    >
      {children}
    </MotionTag>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
  distance?: number;
  as?: "div" | "li" | "span" | "article";
}

export function StaggerItem({
  children,
  className,
  distance = 24,
  as = "div",
}: StaggerItemProps) {
  const reduced = useReducedMotionSafe();
  const MotionTag = motion[as];

  const variants: Variants = {
    hidden: reduced ? { opacity: 0 } : { opacity: 0, y: distance },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduced ? 0.3 : 0.8, ease: [0.16, 1, 0.3, 1] },
    },
  };

  return (
    <MotionTag data-reveal="" variants={variants} className={cn(className)}>
      {children}
    </MotionTag>
  );
}

export default Stagger;
