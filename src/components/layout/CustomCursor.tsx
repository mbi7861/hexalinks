"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { useCursor } from "@/providers/CursorProvider";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

/**
 * A labelled cursor disc ("View project") that only exists while a component
 * has actually asked for one. The native cursor is never hidden, nothing
 * renders on touch devices, and it is skipped entirely under reduced motion —
 * so it can't get in the way of ordinary browsing.
 */
export default function CustomCursor() {
  const { variant, label } = useCursor();
  const reduced = useReducedMotionSafe();
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const [hasMoved, setHasMoved] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const x = useSpring(mouseX, { damping: 26, stiffness: 400, mass: 0.35 });
  const y = useSpring(mouseY, { damping: 26, stiffness: 400, mass: 0.35 });

  const active = finePointer && !reduced && variant === "label";

  useEffect(() => {
    if (!finePointer || reduced) return;
    const handleMove = (event: MouseEvent) => {
      mouseX.set(event.clientX);
      mouseY.set(event.clientY);
      if (!hasMoved) setHasMoved(true);
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [finePointer, reduced, hasMoved, mouseX, mouseY]);

  if (!finePointer || reduced) return null;

  return (
    <AnimatePresence>
      {active && hasMoved && (
        <motion.div
          key="cursor"
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[400] will-change-transform"
          style={{ x, y, translateX: "-50%", translateY: "-50%" }}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.4 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex h-[92px] w-[92px] items-center justify-center rounded-full bg-brand text-center text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-white shadow-[0_10px_40px_-8px_rgba(229,27,35,0.7)]">
            {label}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
