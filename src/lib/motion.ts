import type { CSSProperties } from "react";
import type { Transition } from "framer-motion";

/**
 * Motion system.
 *
 * The point of centralising this is variety with discipline: different kinds of
 * element get different easing curves, durations and physics, so the page reads
 * as choreographed rather than as one `fadeUp` applied to everything.
 *
 * Rule of thumb used throughout:
 *   - heavy/structural things move slowly on `expo` (headlines, media)
 *   - light/small things move quickly, with a touch of overshoot (chips, dots)
 *   - anything the pointer drives is a spring, never a duration
 */

/** Cubic-bezier curves, each with a distinct character. */
export const ease = {
  /** Expo out — fast start, long tail. Entrances of large elements. */
  expo: [0.16, 1, 0.3, 1],
  /** Quint in-out — symmetric. State changes, panels, curtains. */
  quint: [0.83, 0, 0.17, 1],
  /** Gentle sine-ish. Ambient / continuous motion. */
  drift: [0.37, 0, 0.63, 1],
  /** Slight overshoot. Small elements that should feel snappy. */
  snap: [0.34, 1.2, 0.64, 1],
} as const;

/** Duration scale, roughly by visual "mass". */
export const dur = {
  xs: 0.32,
  sm: 0.5,
  md: 0.72,
  lg: 1.0,
  xl: 1.45,
} as const;

/** Spring presets for pointer-driven motion. */
export const spring = {
  /** Slow, weighty — large surfaces following the pointer. */
  heavy: { stiffness: 90, damping: 22, mass: 0.9 },
  /** The default for hover parallax and tilt. */
  glide: { stiffness: 150, damping: 20, mass: 0.55 },
  /** Tight, for cursors and small magnetic elements. */
  tight: { stiffness: 320, damping: 28, mass: 0.4 },
} as const;

export const transition = {
  entrance: { duration: dur.lg, ease: ease.expo } satisfies Transition,
  panel: { duration: dur.md, ease: ease.quint } satisfies Transition,
  micro: { duration: dur.xs, ease: ease.snap } satisfies Transition,
};

/** Start delay for a CSS hero entrance (.nx-rise / .nx-line-rise in globals.css). */
export const entranceDelay = (seconds: number) => ({ "--nx-delay": `${seconds}s` }) as CSSProperties;

/** Shared viewport config so sections trigger at a consistent point. */
export const inView = { once: true, margin: "-12% 0px -12% 0px" } as const;

/**
 * Stagger delay with a decay, so a long list doesn't take forever: the first
 * few items are spaced generously, later ones tighten up.
 */
export function cascade(index: number, step = 0.075, decay = 0.86): number {
  let total = 0;
  let current = step;
  for (let i = 0; i < index; i += 1) {
    total += current;
    current *= decay;
  }
  return total;
}
