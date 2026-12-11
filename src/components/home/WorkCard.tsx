"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import { FramedImage } from "@/components/portfolio/Media";
import { ATTRIBUTION_LABELS, PROJECT_CATEGORY_LABELS, projectPath, type Project } from "@/data/portfolio";
import { useCursor } from "@/providers/CursorProvider";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { cn } from "@/lib/utils";
import { cascade, dur, ease, spring } from "@/lib/motion";

interface WorkCardProps {
  item: Project;
  featured?: boolean;
  index: number;
}

/** Max tilt in degrees. Kept low — past ~5° it stops reading as depth. */
const TILT = 4.5;

/**
 * Editorial work card.
 *
 * Hover (fine pointers only) composes four separate motions rather than one
 * scale: the card tilts toward the pointer in 3D, the media counter-drifts
 * *against* that tilt to create parallax depth, a specular sheen tracks the
 * pointer across the surface, and the label block advances slightly. All of it
 * is spring-driven, so it inherits momentum instead of easing on a fixed clock.
 *
 * Entry is a clip-path wipe with a bright leading edge that travels ahead of
 * the reveal — the media is uncovered rather than faded in.
 */
export default function WorkCard({ item, featured = false, index }: WorkCardProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotionSafe();
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const { setCursorLabel, clearCursor } = useCursor();

  const interactive = finePointer && !reduced;
  const href = projectPath(item.slug);

  // Pointer position, normalised to -0.5…0.5 from the card centre.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  // Raw pixel position, for the sheen.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const hovered = useMotionValue(0);

  const sx = useSpring(px, spring.glide);
  const sy = useSpring(py, spring.glide);
  const lift = useSpring(hovered, spring.glide);

  const rotateY = useTransform(sx, [-0.5, 0.5], [-TILT, TILT]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [TILT, -TILT]);
  // Media counter-moves against the tilt: the parallax that reads as depth.
  const mediaX = useTransform(sx, [-0.5, 0.5], [22, -22]);
  const mediaY = useTransform(sy, [-0.5, 0.5], [16, -16]);
  const mediaScale = useTransform(lift, [0, 1], [1, 1.07]);
  const labelX = useTransform(lift, [0, 1], [0, 6]);
  const sheenOpacity = useTransform(lift, [0, 1], [0, 0.5]);
  const sheen = useMotionTemplate`radial-gradient(420px circle at ${mx}px ${my}px, rgba(255,255,255,0.85), transparent 62%)`;

  const handleMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    if (!interactive) return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    px.set((event.clientX - rect.left) / rect.width - 0.5);
    py.set((event.clientY - rect.top) / rect.height - 0.5);
    mx.set(event.clientX - rect.left);
    my.set(event.clientY - rect.top);
  };

  const handleEnter = () => {
    if (!interactive) return;
    hovered.set(1);
    setCursorLabel("View");
  };

  const handleLeave = () => {
    px.set(0);
    py.set(0);
    hovered.set(0);
    clearCursor();
  };

  const card: Variants = {
    hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 40 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduced ? dur.xs : dur.lg,
        ease: ease.expo,
        delay: reduced ? 0 : cascade(index % 4, 0.09),
      },
    },
  };

  // The media is uncovered top-to-bottom rather than faded.
  const media: Variants = {
    hidden: reduced ? { opacity: 0 } : { clipPath: "inset(100% 0% 0% 0%)" },
    visible: {
      opacity: 1,
      clipPath: "inset(0% 0% 0% 0%)",
      transition: {
        duration: reduced ? dur.xs : dur.xl,
        ease: ease.expo,
        delay: reduced ? 0 : cascade(index % 4, 0.09) + 0.05,
      },
    },
  };

  // Bright edge that runs ahead of the wipe.
  const edge: Variants = {
    hidden: { top: "0%", opacity: 0 },
    visible: {
      top: ["0%", "100%"],
      opacity: [0, 1, 1, 0],
      transition: {
        duration: reduced ? 0 : dur.xl,
        ease: ease.expo,
        delay: reduced ? 0 : cascade(index % 4, 0.09) + 0.05,
      },
    },
  };

  return (
    <motion.article
      ref={ref}
      data-reveal="" variants={card}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-8% 0px -8% 0px" }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      style={interactive ? { perspective: 1100 } : undefined}
      className="group relative h-full"
    >
      {/* ---------- Media ---------- */}
      <motion.div
        data-reveal="" variants={media}
        style={interactive ? { rotateX, rotateY, transformStyle: "preserve-3d" } : undefined}
        className={cn(
          "relative overflow-hidden rounded-[1.05rem] border border-line bg-paper-2 will-change-transform",
          featured ? "aspect-[16/11] md:aspect-[16/10]" : "aspect-[16/11]"
        )}
      >
        <motion.div
          style={
            interactive
              ? { x: mediaX, y: mediaY, scale: mediaScale }
              : undefined
          }
          className="absolute inset-[-7%] will-change-transform"
        >
          <FramedImage layer="backdrop" image={item.cover} sizes={featured ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 1024px) 100vw, 25vw"} />
        </motion.div>

        {/* The cover itself stays still inside the frame, so the parallax never cuts it off. */}
        <FramedImage layer="subject" image={item.cover} inset="5%" sizes={featured ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 1024px) 100vw, 25vw"} />

        {/* Specular sheen tracking the pointer. */}
        {interactive && (
          <motion.div
            aria-hidden="true"
            style={{ backgroundImage: sheen, opacity: sheenOpacity }}
            className="pointer-events-none absolute inset-0 mix-blend-overlay"
          />
        )}

        {/* Leading edge of the entry wipe. */}
        <motion.span
          aria-hidden="true"
          variants={edge}
          className="pointer-events-none absolute inset-x-0 z-10 h-px bg-brand"
        />

        <p className="absolute left-4 top-4 z-10 rounded-full border border-line bg-white/85 px-3 py-1.5 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-ink-dim backdrop-blur-md">
          {ATTRIBUTION_LABELS[item.attribution]}
        </p>

        <span
          aria-hidden="true"
          className="absolute bottom-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white/85 text-ink backdrop-blur-md transition-colors duration-500 group-hover:border-transparent group-hover:bg-brand-deep group-hover:text-white"
        >
          <span className="nx-arrow text-[0.9375rem]">↗</span>
        </span>
      </motion.div>

      {/* ---------- Label ---------- */}
      <motion.div style={interactive ? { x: labelX } : undefined} className="px-1 pb-1 pt-5">
        <h3
          className={cn(
            "font-medium tracking-[-0.028em] text-ink",
            featured ? "text-[1.5rem] md:text-[1.875rem]" : "text-[1.25rem] md:text-[1.375rem]"
          )}
        >
          {item.title}
        </h3>

        <p className="mt-1.5 text-[0.875rem] text-ink-dim transition-colors duration-500 group-hover:text-brand-deep">
          {PROJECT_CATEGORY_LABELS[item.category]} · {item.year}
        </p>

        <p className="mt-3 line-clamp-2 max-w-[46ch] text-[0.9375rem] leading-[1.55] text-ink-dim">{item.summary}</p>
      </motion.div>

      <Link href={href} className="absolute inset-0 z-20 rounded-[1.25rem] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25">
        <span className="sr-only">{`${item.title} case study`}</span>
      </Link>

      <span
        aria-hidden="true"
        className="mt-2 block h-px w-full origin-left scale-x-0 bg-brand-sweep transition-transform duration-[900ms] ease-out-expo group-hover:scale-x-100"
      />
    </motion.article>
  );
}
