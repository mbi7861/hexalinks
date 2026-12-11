"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import AnimatedHeadline from "@/components/motion/AnimatedHeadline";
import MagneticButton from "@/components/motion/MagneticButton";
import NetworkField from "./NetworkField";
import { COMPANY, CONTACT_INFO, basedIn, phoneHref } from "@/data/site";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { entranceDelay } from "@/lib/motion";

/**
 * Hero entrance sequence, in order:
 *   eyebrow → headline lines → supporting copy → CTAs → meta row,
 * while the network field fades up underneath and then drifts continuously.
 * The copy enters with CSS (.nx-rise), so it shows from the first paint
 * instead of waiting for JavaScript.
 */
export default function Hero() {
  const reduced = useReducedMotionSafe();
  const ref = useRef<HTMLElement>(null);

  // Layers leave at different rates as the hero scrolls away. The background
  // lags, the copy leads — the parallax that gives a flat hero depth.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const fieldY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const copyY = useTransform(scrollYProgress, [0, 1], ["0%", "-12%"]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden pb-20 pt-32 md:pb-28 md:pt-44"
      aria-labelledby="hero-heading"
    >
      {/* ---------- Background stack ---------- */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">

        <motion.div
          className="absolute -left-[18%] top-[-22%] h-[46rem] w-[46rem] rounded-full blur-[120px]"
          style={{ background: "radial-gradient(circle, rgba(229,27,35,0.16) 0%, transparent 66%)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.6, ease: "easeOut" }}
        />
        <motion.div
          className="absolute -right-[14%] top-[8%] h-[38rem] w-[38rem] rounded-full blur-[120px]"
          style={{ background: "radial-gradient(circle, rgba(255,196,0,0.20) 0%, transparent 68%)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.6, delay: 0.25, ease: "easeOut" }}
        />

        <motion.div
          className="absolute inset-0"
          style={reduced ? undefined : { y: fieldY }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.8, delay: 0.5, ease: "easeOut" }}
        >
          <NetworkField />
        </motion.div>

        {/* Scrim only behind the copy column, so the field stays legible in the
            open area on the right instead of being washed out everywhere. */}
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-white via-white/70 to-transparent [mask-image:linear-gradient(to_bottom,#000_55%,transparent)] lg:w-[54%]" />
        {/* Soft landing into the next section. */}
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-white" />
      </div>

      <motion.div
        style={reduced ? undefined : { y: copyY, opacity: copyOpacity }}
        className="mx-auto max-w-shell px-gutter"
      >
        <p
          style={entranceDelay(0.1)}
          className="nx-rise flex items-center gap-2.5 text-eyebrow uppercase text-ink-dim"
        >
          <span aria-hidden="true" className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-pulse-slow rounded-full bg-brand opacity-70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
          </span>
          {COMPANY.industry} · {basedIn}
        </p>

        <AnimatedHeadline
          as="h1"
          immediate
          delay={0.25}
          step={0.09}
          className="mt-7 max-w-[19ch] text-display text-ink"
          lines={[
            "Your fleet.",
            "Our priority.",
            <>
              <span className="nx-gradient-text">Loaded</span> and
            </>,
            "moving forward.",
          ]}
        />

        <p style={entranceDelay(0.75)} className="nx-rise mt-8 max-w-[54ch] text-lead text-ink-dim">
          {/* Opens with a plain definition of the company — the sentence search and AI answers quote. */}
          {COMPANY.name} is a truck dispatch and fleet back-office company serving carriers across the
          United States. We source and negotiate loads, coordinate drivers, handle the paperwork and
          follow up on every invoice, so you can focus on growing your fleet.
        </p>

        <div style={entranceDelay(0.9)} className="nx-rise mt-10 flex flex-wrap items-center gap-3">
          <MagneticButton>
            <Link href="/contact" className="nx-cta nx-cta--solid nx-cta--lg">
              <span>Get a Dispatcher</span>
              <span className="nx-arrow" aria-hidden="true">↗</span>
            </Link>
          </MagneticButton>

          <MagneticButton>
            <a href={phoneHref} className="nx-cta nx-cta--outline nx-cta--lg">
              <span>Call {CONTACT_INFO.phone}</span>
            </a>
          </MagneticButton>
        </div>

        {/* Grounded facts only — no invented statistics. */}
        <dl
          style={entranceDelay(1.05)}
          className="nx-rise mt-16 grid max-w-3xl grid-cols-2 gap-x-6 gap-y-8 border-t border-line pt-8 sm:grid-cols-4"
        >
          {[
            { term: "Dispatch", detail: "Load sourcing & rates" },
            { term: "Fleet ops", detail: "Drivers & equipment" },
            { term: "Back office", detail: "Paperwork & billing" },
            { term: "Serving", detail: "Carriers across the US" },
          ].map((fact) => (
            <div key={fact.term}>
              <dt className="text-eyebrow uppercase text-ink-faint">{fact.term}</dt>
              <dd className="mt-2 text-[0.9375rem] text-ink">{fact.detail}</dd>
            </div>
          ))}
        </dl>
      </motion.div>
    </section>
  );
}
