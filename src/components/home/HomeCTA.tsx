"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import AnimatedHeadline from "@/components/motion/AnimatedHeadline";
import MagneticButton from "@/components/motion/MagneticButton";
import Reveal from "@/components/motion/Reveal";
import { CONTACT_INFO, RESPONSE_WINDOW, hasEmail } from "@/data/site";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

/**
 * Closing statement before the footer. Two counter-drifting brand fields sit
 * behind the headline and shift slightly with scroll — enough to feel alive,
 * far short of a parallax stunt.
 */
export default function HomeCTA() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotionSafe();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const driftY = useTransform(scrollYProgress, [0, 1], ["12%", "-12%"]);

  return (
    <section
      ref={ref}
      className="nx-noise relative isolate overflow-hidden py-section"
      aria-labelledby="cta-heading"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-paper-2/60 to-paper-2/60" />

        <motion.div
          className="absolute left-1/2 top-1/2 h-[42rem] w-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px] animate-drift-a"
          style={{
            y: reduced ? 0 : driftY,
            background: "radial-gradient(circle, rgba(229,27,35,0.22) 0%, transparent 66%)",
          }}
        />
        <motion.div
          className="absolute left-[18%] top-[62%] h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[100px] animate-drift-b"
          style={{
            background: "radial-gradient(circle, rgba(181,18,27,0.16) 0%, transparent 68%)",
          }}
        />
        <motion.div
          className="absolute left-[82%] top-[30%] h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[100px] animate-drift-b"
          style={{
            background: "radial-gradient(circle, rgba(255,196,0,0.30) 0%, transparent 68%)",
          }}
        />
      </div>

      <div className="mx-auto max-w-shell px-gutter text-center">
        <Reveal>
          <p className="text-eyebrow uppercase text-ink-dim">New business</p>
        </Reveal>

        <AnimatedHeadline
          as="h2"
          id="cta-heading"
          lines={["Ready to keep", "your trucks loaded?"]}
          className="mx-auto mt-6 max-w-[16ch] text-display text-ink"
        />

        <Reveal delay={0.12}>
          <p className="mx-auto mt-7 max-w-[52ch] text-lead text-ink-dim">
            Tell us about your trucks, equipment and lanes. We&apos;ll show you exactly
            how we&apos;d run dispatch and back office for your operation.
          </p>
        </Reveal>

        <Reveal delay={0.2}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <MagneticButton>
              <Link href="/contact" className="nx-cta nx-cta--solid nx-cta--lg">
                <span>Get Started</span>
                <span className="nx-arrow" aria-hidden="true">↗</span>
              </Link>
            </MagneticButton>

            {hasEmail && (
              <MagneticButton>
                <a href={`mailto:${CONTACT_INFO.email}`} className="nx-cta nx-cta--outline nx-cta--lg">
                  <span>{CONTACT_INFO.email}</span>
                </a>
              </MagneticButton>
            )}
          </div>
        </Reveal>

        <Reveal delay={0.28}>
          <p className="mt-8 text-[0.8125rem] text-ink-faint">
            {RESPONSE_WINDOW} · {CONTACT_INFO.location}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
