"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { cn } from "@/lib/utils";

/**
 * A card that tilts toward the pointer and flips over to its back — the tilt
 * and layered depth follow Aceternity UI's "3D Card Effect" (a perspective
 * container, rotateX/Y from the pointer, content lifted with translateZ),
 * combined with a rotateY flip between two faces.
 *
 * Mouse: hovering flips, moving tilts. Touch: tap flips (links and buttons
 * inside still work). Keyboard: faces get a `flip` callback for a button.
 * Reduced motion: no tilt, and the faces cross-fade instead of rotating.
 * The hidden face is `inert`, so its links can't be tabbed to.
 */
/**
 * Every element inside a face takes part in the 3D scene, so each one must hide
 * its own back — otherwise the back face's background shows through the front.
 */
const FACE = "absolute inset-0 [backface-visibility:hidden] [transform-style:preserve-3d] [&_*]:[backface-visibility:hidden]";

export default function FlipCard3D({
  front,
  back,
  className,
  tilt = 9,
  label,
}: {
  front: (flip: () => void) => ReactNode;
  back: (flip: () => void) => ReactNode;
  className?: string;
  /** Maximum tilt in degrees. */
  tilt?: number;
  /** Accessible name for the card group. */
  label: string;
}) {
  const reduced = useReducedMotionSafe();
  const [flipped, setFlipped] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const lastPointer = useRef<string>("mouse");

  const flip = () => setFlipped((value) => !value);

  useEffect(() => {
    if (frontRef.current) frontRef.current.inert = flipped;
    if (backRef.current) backRef.current.inert = !flipped;
  }, [flipped]);

  const resetTilt = () => {
    bodyRef.current?.style.setProperty("--rx", "0deg");
    bodyRef.current?.style.setProperty("--ry", "0deg");
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== "mouse" || !bodyRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    bodyRef.current.style.setProperty("--rx", `${(-y * tilt).toFixed(2)}deg`);
    bodyRef.current.style.setProperty("--ry", `${(x * tilt).toFixed(2)}deg`);
  };

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    // Mouse users flip by hovering; taps flip unless they hit a link or button.
    if (lastPointer.current === "mouse") return;
    if ((event.target as HTMLElement).closest("a, button")) return;
    flip();
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("group/flip relative [perspective:1400px]", className)}
      onPointerDown={(event) => (lastPointer.current = event.pointerType)}
      onPointerEnter={(event) => {
        lastPointer.current = event.pointerType;
        if (event.pointerType === "mouse") setFlipped(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        setFlipped(false);
        resetTilt();
      }}
      onPointerMove={onPointerMove}
      onClick={onClick}
    >
      <div
        ref={bodyRef}
        className={cn(
          "relative h-full w-full [transform-style:preserve-3d]",
          !reduced && "transition-transform duration-[1400ms] ease-out-expo"
        )}
        style={
          reduced
            ? undefined
            : ({
                transform: `rotateX(var(--rx, 0deg)) rotateY(calc(var(--ry, 0deg) + ${flipped ? 180 : 0}deg))`,
              } as CSSProperties)
        }
      >
        <div
          ref={frontRef}
          aria-hidden={flipped}
          className={cn(
            FACE,
            reduced && "transition-opacity duration-300",
            reduced && flipped && "pointer-events-none opacity-0"
          )}
        >
          {front(flip)}
        </div>
        <div
          ref={backRef}
          aria-hidden={!flipped}
          className={cn(
            FACE,
            reduced ? cn("transition-opacity duration-300", !flipped && "pointer-events-none opacity-0") : "[transform:rotateY(180deg)]"
          )}
        >
          {back(flip)}
        </div>
      </div>
    </div>
  );
}

/** Lifts its content off the card face, like Aceternity's CardItem translateZ. */
export function FlipLayer({ depth, className, children }: { depth: number; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn("[backface-visibility:hidden] [transform-style:preserve-3d]", className)}
      style={{ transform: `translateZ(${depth}px)` }}
    >
      {children}
    </div>
  );
}
