"use client";

import { motion } from "framer-motion";
import AnimatedHeadline from "@/components/motion/AnimatedHeadline";
import { basedIn } from "@/data/site";
import { entranceDelay } from "@/lib/motion";

/** Contact page opener — same entrance grammar as the home hero, shorter. The copy enters with CSS, before JavaScript loads. */
export default function ContactHero() {
  return (
    <section className="relative isolate overflow-hidden pb-14 pt-32 md:pb-20 md:pt-44">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <motion.div
          className="absolute -top-[30%] left-1/2 h-[42rem] w-[80rem] -translate-x-1/2 rounded-full blur-[130px]"
          style={{ background: "radial-gradient(ellipse, rgba(229,27,35,0.18) 0%, rgba(255,196,0,0.14) 48%, transparent 72%)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white" />
      </div>

      <div className="mx-auto max-w-shell px-gutter">
        <p style={entranceDelay(0.05)} className="nx-rise text-eyebrow uppercase text-ink-dim">
          Contact · {basedIn}
        </p>

        <AnimatedHeadline
          as="h1"
          immediate
          delay={0.18}
          className="mt-6 max-w-[16ch] text-display text-ink"
          lines={[
            "Let's grow",
            <>
              your fleet{" "}
              <span className="nx-gradient-text">together.</span>
            </>,
          ]}
        />

        <p style={entranceDelay(0.6)} className="nx-rise mt-8 max-w-[56ch] text-lead text-ink-dim">
          Tell us about your trucks, your lanes and where you need help.
          We&apos;ll put together the support that fits your operation.
        </p>
      </div>
    </section>
  );
}
