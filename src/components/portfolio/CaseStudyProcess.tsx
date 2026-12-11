"use client";

import { useRef } from "react";
import SectionIntro from "@/components/experience/SectionIntro";
import type { Project } from "@/data/portfolio";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/**
 * How the project was built, then what makes it work.
 * Process: steps along a rail that fills with scroll (desktop) — numbered
 * nodes light up as the fill reaches them. Features: a deep-blue band with
 * glass tiles, so the page changes rhythm halfway down.
 */
export default function CaseStudyProcess({ project }: { project: Project }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.desktop, () => {
        gsap.fromTo(
          "[data-rail-fill]",
          { scaleX: 0 },
          { scaleX: 1, ease: "none", scrollTrigger: { trigger: "[data-steps]", start: "top 75%", end: "bottom 55%", scrub: 0.6 } }
        );
      });
      mm.add(MQ.motion, () => {
        gsap.utils.toArray<HTMLElement>("[data-step]").forEach((step, index) => {
          gsap.fromTo(
            step,
            { opacity: 0, y: 36 },
            { opacity: 1, y: 0, duration: 1, delay: index * 0.08, ease: "nx.expo", scrollTrigger: { trigger: "[data-steps]", start: "top 78%", once: true } }
          );
        });
        gsap.utils.toArray<HTMLElement>("[data-feature]").forEach((feature, index) => {
          gsap.fromTo(
            feature,
            { opacity: 0, y: 40, rotateX: -12 },
            { opacity: 1, y: 0, rotateX: 0, duration: 1.1, delay: index * 0.1, ease: "nx.expo", scrollTrigger: { trigger: "[data-features]", start: "top 75%", once: true } }
          );
        });
      });
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef}>
      <section aria-labelledby="case-process" className="relative py-section">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />
        <div className="mx-auto max-w-shell px-gutter">
          <SectionIntro
            id="case-process"
            eyebrow="How it was built"
            lines={["From first brief", "to production."]}
            description={`How this build was organised: ${project.process.length} stages, each with its own hand-off.`}
          />

          <ol data-steps className="relative mt-16 grid gap-10 lg:mt-20 lg:gap-8" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 14rem), 1fr))` }}>
            <span aria-hidden="true" className="absolute inset-x-0 top-5 hidden h-px bg-line lg:block">
              <span data-rail-fill className="block h-full origin-left bg-brand-sweep" />
            </span>
            {project.process.map((step, index) => (
              <li key={`${step.title}-${index}`} data-step className="relative">
                <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-brand/30 bg-white text-[0.8125rem] font-medium tabular-nums text-brand-deep shadow-[0_10px_24px_-14px_rgba(181,18,27,0.6)]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-6 text-[1.25rem] font-medium tracking-[-0.025em] text-ink">{step.title}</h3>
                <p className="mt-3 text-[0.9375rem] leading-[1.65] text-ink-dim">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="case-features" className="relative overflow-hidden py-section text-white" style={{ background: "linear-gradient(150deg, #1F2226 0%, #B5121B 60%, #EE3B1F 100%)" }}>
        <div aria-hidden="true" className="nx-grid-lines absolute inset-0 opacity-[0.08]" />
        <div aria-hidden="true" className="absolute -right-40 top-0 h-[36rem] w-[36rem] rounded-full bg-[#FFC400]/20 blur-[120px]" />
        <div className="relative mx-auto max-w-shell px-gutter">
          <p className="flex items-center gap-3 text-eyebrow uppercase text-white/60">
            <span aria-hidden="true" className="h-px w-8 bg-white/30" />
            Key features
          </p>
          <h2 id="case-features" className="mt-6 max-w-[22ch] text-display-sm">
            {project.featuresTitle}
          </h2>

          <div data-features className="mt-14 grid gap-4 [perspective:1200px] md:grid-cols-2 lg:grid-cols-3">
            {project.features.map((feature, index) => (
              <article
                key={`${feature.title}-${index}`}
                data-feature
                className="group relative overflow-hidden rounded-[1.5rem] border border-white/15 bg-white/[0.07] p-7 backdrop-blur-sm transition-colors duration-500 hover:bg-white/[0.12] md:p-8"
              >
                <span aria-hidden="true" className="block bg-gradient-to-b from-white/70 to-white/10 bg-clip-text text-[4rem] font-medium leading-none tracking-[-0.06em] text-transparent">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-8 text-[1.375rem] font-medium tracking-[-0.025em]">{feature.title}</h3>
                <p className="mt-3 text-[0.9375rem] leading-[1.65] text-white/75">{feature.body}</p>
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-white/60 transition-transform duration-700 ease-out-expo group-hover:scale-x-100" />
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
