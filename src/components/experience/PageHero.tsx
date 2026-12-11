"use client";

import { useMemo, useRef, type ReactNode } from "react";
import SplitHeadline from "@/components/motion/SplitHeadline";
import LottieAnimation from "./LottieAnimation";
import { scrollCueAnimation } from "@/lib/lottie";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { entranceDelay } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface HeroFact {
  term: string;
  detail: ReactNode;
}

interface PageHeroProps {
  id: string;
  eyebrow: string;
  lines: ReactNode[];
  lead: ReactNode;
  facts?: HeroFact[];
  /** CTAs or anything else under the lead. */
  children?: ReactNode;
  /** Shorter opener with no scroll cue — for pages whose content should start above the fold. */
  compact?: boolean;
}

/**
 * Shared opener for every brand page, matching the home hero's composition:
 * copy on the left over a scrim, the page's particle formation on the right
 * (drawn by the site backdrop).
 *
 * In: eyebrow → headline lines → lead → actions → facts, with CSS (.nx-rise),
 * so the copy shows from the first paint instead of waiting for JavaScript.
 * Out: as you scroll away the copy lifts and fades on a scrub, and the scroll
 * cue drops out first.
 */
export default function PageHero({ id, eyebrow, lines, lead, facts, children, compact = false }: PageHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const cue = useMemo(() => (compact ? null : scrollCueAnimation()), [compact]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        const exit = gsap
          .timeline({
            scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: 0.8 },
          })
          .to("[data-hero-copy]", { yPercent: -14, opacity: 0, ease: "none" }, 0);
        if (!compact) exit.to("[data-hero-cue]", { opacity: 0, y: 20, ease: "none", duration: 0.25 }, 0);
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby={id}
      className={cn(
        "relative isolate flex flex-col justify-center overflow-hidden pt-32 md:pt-44",
        compact ? "pb-14 md:pb-20" : "min-h-[88svh] pb-24 md:pb-28"
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {/* Scrim behind the copy column only — the formation stays crisp on the right. */}
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-white via-white/75 to-transparent [mask-image:linear-gradient(to_bottom,#000_55%,transparent)] lg:w-[58%]" />
      </div>

      <div data-hero-copy className="mx-auto w-full max-w-shell px-gutter">
        <p
          style={entranceDelay(0.15)}
          className="nx-rise flex items-center gap-2.5 text-eyebrow uppercase text-ink-dim"
        >
          <span aria-hidden="true" className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-pulse-slow rounded-full bg-brand opacity-70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
          </span>
          {eyebrow}
        </p>

        <SplitHeadline
          as="h1"
          id={id}
          immediate
          delay={0.3}
          lines={lines}
          className="mt-7 max-w-[18ch] text-display text-ink"
        />

        <p style={entranceDelay(0.55)} className="nx-rise mt-8 max-w-[54ch] text-lead text-ink-dim">
          {lead}
        </p>

        {children && (
          <div style={entranceDelay(0.67)} className="nx-rise mt-10 flex flex-wrap items-center gap-3">
            {children}
          </div>
        )}

        {facts && facts.length > 0 && (
          <dl
            style={entranceDelay(children ? 0.79 : 0.67)}
            className="nx-rise mt-16 grid max-w-3xl grid-cols-2 gap-x-6 gap-y-8 border-t border-line pt-8 sm:grid-cols-4"
          >
            {facts.map((fact) => (
              <div key={fact.term}>
                <dt className="text-eyebrow uppercase text-ink-faint">{fact.term}</dt>
                <dd className="mt-2 text-[0.9375rem] text-ink">{fact.detail}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {cue && (
        <div
          data-hero-cue
          className="absolute bottom-8 left-gutter hidden items-center gap-3 text-eyebrow uppercase text-ink-faint md:flex"
        >
          <LottieAnimation animationData={cue} className="h-10 w-7" />
          Scroll
        </div>
      )}
    </section>
  );
}
