"use client";

import { useRef } from "react";
import SplitHeadline from "@/components/motion/SplitHeadline";
import { FramedImage } from "./Media";
import type { Project } from "@/data/portfolio";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

const STORY = [
  { key: "challenge", label: "The challenge" },
  { key: "solution", label: "The solution" },
  { key: "deliverables", label: "What was delivered" },
] as const;

/**
 * The brief as a statement beside the hero image, then challenge → solution →
 * delivery as three rows: a sticky label on the left, the text on the right,
 * each row's rule drawing across as it arrives.
 */
export default function CaseStudyStory({ project }: { project: Project }) {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo(
          "[data-story-image]",
          { clipPath: "inset(0% 0% 100% 0% round 1.5rem)" },
          { clipPath: "inset(0% 0% 0% 0% round 1.5rem)", duration: 1.4, ease: "nx.expo", scrollTrigger: { trigger: "[data-story-image]", start: "top 80%", once: true } }
        );
        gsap.utils.toArray<HTMLElement>("[data-story-row]").forEach((row) => {
          gsap.from(row.querySelector("[data-story-rule]"), {
            scaleX: 0,
            transformOrigin: "left center",
            duration: 1.3,
            ease: "nx.expo",
            scrollTrigger: { trigger: row, start: "top 85%", once: true },
          });
          gsap.fromTo(
            row.querySelectorAll("[data-story-fade]"),
            { opacity: 0, y: 28 },
            { opacity: 1, y: 0, duration: 1, stagger: 0.1, ease: "nx.expo", scrollTrigger: { trigger: row, start: "top 80%", once: true } }
          );
        });
      });
    },
    { scope: rootRef }
  );

  return (
    <section ref={rootRef} aria-labelledby="case-brief" className="relative py-section">
      <div className="mx-auto max-w-shell px-gutter">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
          <div className="lg:col-span-6">
            <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
              <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
              The brief
            </p>
            <SplitHeadline as="h2" id="case-brief" by="words" lines={[project.headline]} className="mt-6 text-display-sm text-ink" />
          </div>
          <div data-story-image className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] border border-line bg-paper-2 lg:col-span-6">
            <FramedImage image={project.heroImage} sizes="(max-width: 1024px) 100vw, 50vw" />
          </div>
        </div>

        <div className="mt-20 lg:mt-28">
          {STORY.map((item, index) => (
            <article key={item.key} data-story-row className="relative grid gap-6 py-10 md:py-14 lg:grid-cols-12 lg:gap-16">
              <span data-story-rule aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-line" />
              <div className="lg:col-span-4">
                <div className="lg:sticky lg:top-32">
                  <p data-story-fade className="text-eyebrow tabular-nums text-brand">{String(index + 1).padStart(2, "0")}</p>
                  <h3 data-story-fade className="mt-3 text-[clamp(1.5rem,2.6vw,2.25rem)] font-medium tracking-[-0.03em] text-ink">
                    {item.label}
                  </h3>
                </div>
              </div>
              <p data-story-fade className="max-w-[62ch] text-[clamp(1.0625rem,1.35vw,1.25rem)] leading-[1.7] text-ink-dim lg:col-span-8">
                {project[item.key]}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
