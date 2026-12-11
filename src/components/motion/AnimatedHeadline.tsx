"use client";

import { Fragment, type ElementType, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";
import { ease, entranceDelay } from "@/lib/motion";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

interface AnimatedHeadlineProps {
  /**
   * One entry per visual line. Passing lines explicitly (rather than splitting a
   * string) keeps the line breaks art-directed instead of accidental.
   */
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
  as?: ElementType;
  /** Play on mount (hero) rather than on scroll (section headings). */
  immediate?: boolean;
  delay?: number;
  step?: number;
  /** Forwarded to the rendered tag so sections can be labelled by their heading. */
  id?: string;
}

/**
 * Masked line-by-line headline reveal: each line slides up from behind its own
 * clipping box. Reduced motion swaps it for a single fade with no travel.
 */
export default function AnimatedHeadline({
  lines,
  className,
  lineClassName,
  as: Tag = "h2",
  immediate = false,
  delay = 0,
  step = 0.085,
  id,
}: AnimatedHeadlineProps) {
  const reduced = useReducedMotionSafe();

  const container: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reduced ? 0 : step,
        delayChildren: reduced ? 0 : delay,
      },
    },
  };

  const line: Variants = {
    hidden: reduced
      ? { opacity: 0 }
      : { y: "112%", x: "-1.5%", opacity: 0, filter: "blur(6px)" },
    visible: {
      y: "0%",
      x: "0%",
      opacity: 1,
      filter: "blur(0px)",
      transition: reduced
        ? { duration: 0.35 }
        : {
            // The blur clears faster than the line settles, so the type is
            // legible before it finishes moving.
            y: { duration: 1.05, ease: ease.expo },
            x: { duration: 1.25, ease: ease.expo },
            opacity: { duration: 0.55, ease: "easeOut" },
            filter: { duration: 0.7, ease: "easeOut" },
          },
    },
  };

  // Page openers (immediate) animate with CSS from the first paint: a hero
  // headline must never wait for JavaScript to become visible.
  if (immediate) {
    return (
      <Tag id={id} className={cn(className)}>
        <span className="block">
          {lines.map((content, i) => (
            <Fragment key={i}>
              <span className={cn("block overflow-hidden pb-[0.12em] -mb-[0.12em]", lineClassName)}>
                <span style={entranceDelay(delay + i * step)} className="nx-line-rise block">
                  {content}
                </span>
              </span>
              {i < lines.length - 1 && " "}
            </Fragment>
          ))}
        </span>
      </Tag>
    );
  }

  return (
    <Tag id={id} className={cn(className)}>
      <motion.span
        initial="hidden"
        variants={container}
        className="block"
        whileInView="visible"
        viewport={{ once: true, margin: "-12% 0px -12% 0px" }}
      >
        {lines.map((content, i) => (
          <Fragment key={i}>
            {/* The wrapper is the mask; pb/-mb keeps descenders from being clipped. */}
            <span className={cn("block overflow-hidden pb-[0.12em] -mb-[0.12em]", lineClassName)}>
              <motion.span data-reveal="" variants={line} className="block will-change-transform">
                {content}
              </motion.span>
            </span>
            {/* Invisible between block lines, but keeps words apart in the HTML crawlers read. */}
            {i < lines.length - 1 && " "}
          </Fragment>
        ))}
      </motion.span>
    </Tag>
  );
}
