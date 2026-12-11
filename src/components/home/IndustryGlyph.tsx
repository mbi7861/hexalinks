"use client";

import { motion } from "framer-motion";
import type { IndustryIcon } from "@/data/industries";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { ease } from "@/lib/motion";

/**
 * Line icon per sector, drawn in the same hand as ServiceGlyph: 44-unit grid,
 * round caps, and strokes that draw themselves in when the card enters view.
 * `animate={false}` renders them static (admin icon picker).
 */
export default function IndustryGlyph({
  icon,
  size = 44,
  strokeWidth = 1.25,
  animate = true,
}: {
  icon: IndustryIcon;
  size?: number;
  strokeWidth?: number;
  animate?: boolean;
}) {
  const reduced = useReducedMotionSafe();

  const draw = (i: number) =>
    reduced || !animate
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0 },
          whileInView: { pathLength: 1, opacity: 1 },
          viewport: { once: true, margin: "-15% 0px" },
          transition: {
            pathLength: { duration: 1, ease: ease.expo, delay: 0.1 + i * 0.1 },
            opacity: { duration: 0.2, delay: 0.1 + i * 0.1 },
          },
        };

  const common = {
    width: size,
    height: size,
    viewBox: "0 0 44 44",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
  };

  switch (icon) {
    case "health":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M22 36S8 27.5 8 17.5A7.5 7.5 0 0 1 22 13.7 7.5 7.5 0 0 1 36 17.5C36 27.5 22 36 22 36Z" />
          <motion.path {...draw(1)} d="M12.5 22h5l2.5-4.5 3.5 8 2.5-3.5h5.5" />
        </svg>
      );
    case "property":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M7 36V20l11-9 11 9v16" />
          <motion.path {...draw(1)} d="M29 36V17h9v19" />
          <motion.path {...draw(2)} d="M15 36v-8h6v8" />
          <motion.path {...draw(3)} d="M4 36h37M32.5 22h2M32.5 28h2" />
        </svg>
      );
    case "education":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M4 17 22 9l18 8-18 8L4 17Z" />
          <motion.path {...draw(1)} d="M11.5 21v8.5c0 2.5 4.7 5 10.5 5s10.5-2.5 10.5-5V21" />
          <motion.path {...draw(2)} d="M40 17v10" />
        </svg>
      );
    case "automotive":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M5 30v-6.5l5.5-9h17l7 9H39a2 2 0 0 1 2 2V30h-3.5M9.5 30H5M16.5 30h11" />
          <motion.path {...draw(1)} d="M10 23.5h24" />
          <motion.circle {...draw(2)} cx="13" cy="30" r="3.5" />
          <motion.circle {...draw(3)} cx="31" cy="30" r="3.5" />
        </svg>
      );
    case "fitness":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M15 22h14" />
          <motion.rect {...draw(1)} x="9" y="13" width="6" height="18" rx="2" />
          <motion.rect {...draw(2)} x="29" y="13" width="6" height="18" rx="2" />
          <motion.path {...draw(3)} d="M5 18v8M39 18v8" />
        </svg>
      );
    case "commerce":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M9 15h26l-2 21H11L9 15Z" />
          <motion.path {...draw(1)} d="M16 19v-5a6 6 0 0 1 12 0v5" />
        </svg>
      );
    case "social":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M6 8h19a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H14l-6 5v-5H6a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3Z" />
          <motion.path {...draw(1)} d="M32 17h6a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-1v5l-6-5h-8a3 3 0 0 1-3-3v-1" />
          <motion.path {...draw(2)} d="M10 14h11M10 18.5h7" />
        </svg>
      );
    case "services":
      return (
        <svg {...common}>
          <motion.rect {...draw(0)} x="6" y="14" width="32" height="22" rx="3" />
          <motion.path {...draw(1)} d="M16 14v-3a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" />
          <motion.path {...draw(2)} d="M6 23.5h13M25 23.5h13M19 21.5h6v4h-6z" />
        </svg>
      );
    case "startup":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M22 5c6 5 8.5 12 7.5 20l-2.5 5h-10l-2.5-5c-1-8 1.5-15 7.5-20Z" />
          <motion.circle {...draw(1)} cx="22" cy="17" r="3" />
          <motion.path {...draw(2)} d="M14.8 24.5 10 29.5l1 5.5 5-3M29.2 24.5l4.8 5-1 5.5-5-3" />
          <motion.path {...draw(3)} d="M19.5 34.5 22 40l2.5-5.5" />
        </svg>
      );
    case "finance":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M6 16.5 22 8l16 8.5H6Z" />
          <motion.path {...draw(1)} d="M11 20v11M18 20v11M26 20v11M33 20v11" />
          <motion.path {...draw(2)} d="M6 35h32" />
        </svg>
      );
    case "logistics":
      return (
        <svg {...common}>
          <motion.path {...draw(0)} d="M4 12h22v18H4zM26 18h7.5l5.5 6v6H26" />
          <motion.circle {...draw(1)} cx="11" cy="31.5" r="3.5" />
          <motion.circle {...draw(2)} cx="32" cy="31.5" r="3.5" />
        </svg>
      );
    case "travel":
      return (
        <svg {...common}>
          <motion.circle {...draw(0)} cx="22" cy="22" r="15" />
          <motion.path {...draw(1)} d="M22 7c-5 4-7.5 9.3-7.5 15S17 33 22 37c5-4 7.5-9.3 7.5-15S27 11 22 7Z" />
          <motion.path {...draw(2)} d="M7 22h30M9.5 14.5h25M9.5 29.5h25" />
        </svg>
      );
  }
}
