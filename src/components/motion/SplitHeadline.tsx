"use client";

import { Fragment, useRef, type ElementType, type ReactNode } from "react";
import { gsap, MQ, SplitText, useGSAP } from "@/lib/gsap";
import { entranceDelay } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface SplitHeadlineProps {
  /** One entry per visual line, so line breaks stay art-directed. */
  lines: ReactNode[];
  as?: ElementType;
  id?: string;
  className?: string;
  /** Characters for display type; words read better on smaller headings. */
  by?: "chars" | "words";
  /** Play on mount (page heroes) rather than when scrolled into view. */
  immediate?: boolean;
  delay?: number;
}

/** DOM order, so a stagger runs left-to-right, top-to-bottom. */
const byDocumentOrder = (a: Element, b: Element) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * GSAP SplitText headline: every character rises out of its line's mask with a
 * slight rotation, staggered across the whole heading.
 *
 * Gradient-highlighted words (.nx-gradient-text) are animated as one piece —
 * splitting them would break the background-clip gradient.
 *
 * Server-rendered hidden (inline opacity 0, which the <noscript> rule in the
 * root layout overrides) so there is no flash of the settled text before the
 * animation takes over.
 *
 * Page openers (immediate) are the exception: their lines rise with CSS from
 * the first paint, so a hero headline never waits for JavaScript.
 */
export default function SplitHeadline({
  lines,
  as: Tag = "h2",
  id,
  className,
  by = "chars",
  immediate = false,
  delay = 0,
}: SplitHeadlineProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root || immediate) return;
      const mm = gsap.matchMedia();

      mm.add({ motion: MQ.motion, reduced: MQ.reduced }, (context) => {
        const { motion } = context.conditions as { motion: boolean };
        gsap.set(root, { opacity: 1 });

        if (!motion) {
          gsap.from(root, { opacity: 0, duration: 0.4, delay: immediate ? delay : 0 });
          return;
        }

        const inners = root.querySelectorAll<HTMLElement>("[data-split-line]");
        const highlights = Array.from(root.querySelectorAll<HTMLElement>(".nx-gradient-text"));
        const split = SplitText.create(inners, {
          type: by === "chars" ? "words,chars" : "words",
          ignore: ".nx-gradient-text",
          aria: "none",
        });

        if (highlights.length) gsap.set(highlights, { display: "inline-block" });
        const pieces = (by === "chars" ? split.chars : split.words) as Element[];
        const targets = [...pieces, ...highlights].sort(byDocumentOrder);

        gsap.fromTo(
          targets,
          { yPercent: 118, rotate: by === "chars" ? 8 : 4, transformOrigin: "0% 100%" },
          {
            yPercent: 0,
            rotate: 0,
            duration: 1.2,
            ease: "nx.expo",
            stagger: by === "chars" ? 0.018 : 0.055,
            delay: immediate ? delay : 0,
            scrollTrigger: immediate ? undefined : { trigger: root, start: "top 88%", once: true },
          }
        );

        return () => split.revert();
      });
    },
    { scope: ref }
  );

  return (
    <Tag ref={ref} id={id} className={cn(className)} style={immediate ? undefined : { opacity: 0 }}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {/* The outer span is the mask; pb/-mb keeps descenders unclipped. */}
          <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
            <span
              data-split-line
              style={immediate ? entranceDelay(delay + i * 0.09) : undefined}
              className={cn("block", immediate && "nx-line-rise")}
            >
              {line}
            </span>
          </span>
          {/* Invisible between block lines, but keeps words apart in the HTML crawlers read. */}
          {i < lines.length - 1 && " "}
        </Fragment>
      ))}
    </Tag>
  );
}
