"use client";

import { motion } from "framer-motion";
import type { OfferingGlyph } from "@/data/offerings";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { ease } from "@/lib/motion";

/**
 * Small line-drawn glyph per service, drawn rather than iconified so the six
 * cards share one visual language instead of looking like a picked icon set.
 *
 * Each stroke draws itself in when the card enters the viewport — the geometry
 * is constructed in front of the visitor instead of appearing. `pathLength`
 * lets framer-motion animate the dash offset without hard-coding path lengths.
 */
export default function ServiceGlyph({
  glyph,
  size = 44,
  strokeWidth = 1.25,
  className,
}: {
  glyph: OfferingGlyph;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const reduced = useReducedMotionSafe();

  /** Applied to every stroke; `i` staggers the draw within a glyph. */
  const draw = (i: number) =>
    reduced
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0 },
          whileInView: { pathLength: 1, opacity: 1 },
          // Half the glyph on screen is enough — a margin-based trigger never fires for
          // an item at the very bottom of a page that can't scroll any further.
          viewport: { once: true, amount: 0.5 },
          transition: {
            pathLength: { duration: 1.1, ease: ease.expo, delay: 0.15 + i * 0.12 },
            opacity: { duration: 0.25, delay: 0.15 + i * 0.12 },
          },
        };

  const common = {
    width: size,
    height: size,
    className,
    viewBox: "0 0 44 44",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
  };

  switch (glyph) {
    case "truck":
      return (
        <svg {...common}>
          <motion.rect {...draw(0)} x="4" y="12" width="24" height="16" rx="1.5" />
          <motion.path {...draw(1)} d="M28 16h7l5 6v6H28z" />
          <motion.circle {...draw(2)} cx="11" cy="31" r="3" />
          <motion.circle {...draw(3)} cx="33" cy="31" r="3" />
          <motion.path {...draw(4)} d="M4 38h36" />
        </svg>
      );
    case "route":
      return (
        <svg {...common}>
          <motion.circle {...draw(0)} cx="10" cy="34" r="3" />
          <motion.path {...draw(1)} d="M13 32l9-3-5-8 10-4 4-4" />
          <motion.circle {...draw(2)} cx="34" cy="10" r="3" />
          <motion.path {...draw(3)} d="M6 40h8M30 40h8" />
        </svg>
      );
    case "document":
      return (
        <svg {...common}>
          <motion.rect {...draw(0)} x="10" y="6" width="24" height="32" rx="3" />
          <motion.path {...draw(1)} d="M15 14h14M15 20h14" />
          <motion.path {...draw(2)} d="M15 26h8" />
          <motion.path {...draw(3)} d="M24 32l3 3 5-6" />
        </svg>
      );
    case "invoice":
      return (
        <svg {...common}>
          <motion.rect {...draw(0)} x="8" y="6" width="28" height="32" rx="3" />
          <motion.path {...draw(1)} d="M22 11v22" />
          <motion.path {...draw(2)} d="M27 15h-8l-2 3 2 3 6 2 2 3-2 3h-8" />
        </svg>
      );
    case "people":
      return (
        <svg {...common}>
          <motion.circle {...draw(0)} cx="16" cy="15" r="5" />
          <motion.path {...draw(1)} d="M6 35l2-7 8-4 8 4 2 7" />
          <motion.circle {...draw(2)} cx="31" cy="17" r="4" />
          <motion.path {...draw(3)} d="M28 24h5l5 4 1 5" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M22 5l14 5v12L22 39 8 22V10z" />
          <motion.path {...draw(1)} d="M16 21l4 4 8-9" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...common}>
          <motion.rect {...draw(0)} x="7" y="10" width="30" height="28" rx="3" />
          <motion.path {...draw(1)} d="M7 17h30" />
          <motion.path {...draw(2)} d="M15 6v6M29 6v6" />
          <motion.path {...draw(3)} d="M16 27l4 4 8-8" />
        </svg>
      );
    case "headset":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M9 24v-6l4-7 9-3 9 3 4 7v6" />
          <motion.rect {...draw(1)} x="7" y="22" width="6" height="10" rx="2" />
          <motion.rect {...draw(2)} x="31" y="22" width="6" height="10" rx="2" />
          <motion.path {...draw(3)} d="M34 32l-3 5h-7" />
        </svg>
      );
    case "neural":
      return (
        <svg {...common}>
          <motion.circle {...draw(0)} cx="8" cy="14" r="2.5" />
          <motion.circle {...draw(1)} cx="8" cy="30" r="2.5" />
          <motion.circle {...draw(2)} cx="22" cy="22" r="2.5" />
          <motion.circle {...draw(3)} cx="36" cy="12" r="2.5" />
          <motion.circle {...draw(4)} cx="36" cy="32" r="2.5" />
          <motion.path {...draw(5)} d="M10.4 15.2 19.6 20.8M10.4 28.8 19.6 23.2M24.4 20.9 33.6 13.1M24.4 23.1 33.6 30.9" />
        </svg>
      );
    case "browser":
      return (
        <svg {...common}>
          <motion.rect {...draw(0)} x="6" y="9" width="32" height="26" rx="3" />
          <motion.path {...draw(1)} d="M6 17h32" />
          <motion.circle {...draw(2)} cx="11" cy="13" r="1" />
          <motion.circle {...draw(3)} cx="15" cy="13" r="1" />
          <motion.path {...draw(4)} d="M13 24h10M13 29h18" />
        </svg>
      );
    case "device":
      return (
        <svg {...common}>
          <motion.rect {...draw(0)} x="13" y="5" width="18" height="34" rx="4" />
          <motion.path {...draw(1)} d="M19 10h6" />
          <motion.path {...draw(2)} d="M18 22h8M18 27h5" />
          <motion.circle {...draw(3)} cx="22" cy="34" r="1.2" />
        </svg>
      );
    case "grid":
      return (
        <svg {...common}>
          <motion.rect {...draw(0)} x="6" y="6" width="14" height="14" rx="2.5" />
          <motion.rect {...draw(1)} x="24" y="6" width="14" height="14" rx="7" />
          <motion.rect {...draw(2)} x="6" y="24" width="14" height="14" rx="7" />
          <motion.rect {...draw(3)} x="24" y="24" width="14" height="14" rx="2.5" />
        </svg>
      );
    case "database":
      return (
        <svg {...common}>
          <motion.ellipse {...draw(0)} cx="22" cy="10" rx="13" ry="4.5" />
          <motion.path {...draw(1)} d="M9 10v24M35 10v24" />
          <motion.path {...draw(2)} d="M9 22c0 2.5 5.8 4.5 13 4.5s13-2 13-4.5" />
          <motion.path {...draw(3)} d="M9 34c0 2.5 5.8 4.5 13 4.5s13-2 13-4.5" />
        </svg>
      );
    case "blocks":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M22 5 36 13v18L22 39 8 31V13z" />
          <motion.path {...draw(1)} d="M22 5v16M22 21 8 13M22 21l14-8M22 21v18" />
        </svg>
      );
  }
}
