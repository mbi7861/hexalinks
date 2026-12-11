"use client";

import { useRef } from "react";
import SectionIntro from "@/components/experience/SectionIntro";
import { BrowserFrame, PhoneFrame, ProjectImage } from "./Media";
import type { Project } from "@/data/portfolio";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/**
 * The screens. Mobile apps: a row of phones that slides sideways by exactly its
 * overflow as you scroll past (desktop), so every phone passes through view;
 * it swipes on touch and scrolls sideways with reduced motion. Alternate
 * phones are offset for rhythm.
 * Web platforms: browser windows in an editorial grid, the first one wide.
 */
export default function CaseStudyScreens({ project }: { project: Project }) {
  const rootRef = useRef<HTMLElement>(null);
  const mobile = project.category === "mobile";

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.desktop, () => {
        const viewport = rootRef.current?.querySelector<HTMLElement>("[data-phones-viewport]");
        const row = viewport?.querySelector<HTMLElement>("[data-phones]");
        if (mobile && viewport && row) {
          const overflow = () => Math.max(0, row.scrollWidth - viewport.clientWidth);
          gsap.fromTo(
            row,
            { x: 0 },
            {
              x: () => -overflow(),
              ease: "none",
              scrollTrigger: { trigger: viewport, start: "top 85%", end: "bottom 15%", scrub: 0.6, invalidateOnRefresh: true },
            }
          );
        }
      });
      mm.add(MQ.motion, () => {
        gsap.utils.toArray<HTMLElement>("[data-screen]").forEach((screen, index) => {
          gsap.fromTo(
            screen,
            { opacity: 0, y: 60 },
            { opacity: 1, y: 0, duration: 1.2, delay: (index % 4) * 0.08, ease: "nx.expo", scrollTrigger: { trigger: screen, start: "top 90%", once: true } }
          );
        });
      });
    },
    { scope: rootRef, dependencies: [mobile] }
  );

  if (project.screens.length === 0) return null;

  // Web grid: the first screen is wide, and so is a last one that would sit alone.
  const count = project.screens.length;
  const isWide = (index: number) => index === 0 || (index === count - 1 && (count - 1) % 2 === 1);

  return (
    <section ref={rootRef} aria-labelledby="case-screens" className="relative overflow-hidden py-section">
      <div className="mx-auto max-w-shell px-gutter">
        <SectionIntro
          id="case-screens"
          eyebrow={`Screens · ${String(project.screens.length).padStart(2, "0")}`}
          lines={mobile ? ["The app,", "screen by screen."] : ["The platform,", "page by page."]}
        />
      </div>

      {mobile ? (
        <div
          data-phones-viewport
          className="mt-14 overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:lg:overflow-hidden [&::-webkit-scrollbar]:hidden"
        >
          <ul data-phones className="flex w-max snap-x snap-mandatory gap-5 px-gutter pb-16 md:gap-8 lg:snap-none">
            {project.screens.map((screen, index) => (
              <li key={`${screen.src}-${index}`} data-screen className={index % 2 === 1 ? "snap-center lg:translate-y-12" : "snap-center"}>
                <PhoneFrame className="w-[13.5rem] md:w-[15.5rem]">
                  <ProjectImage image={screen} sizes="248px" className="object-top" />
                </PhoneFrame>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className="mx-auto mt-14 grid max-w-shell gap-5 px-gutter md:grid-cols-2 md:gap-6">
          {project.screens.map((screen, index) => (
            <li key={`${screen.src}-${index}`} data-screen className={isWide(index) ? "md:col-span-2" : undefined}>
              <BrowserFrame label={project.title}>
                <div className={isWide(index) ? "relative aspect-[16/9]" : "relative aspect-[16/10]"}>
                  <ProjectImage image={screen} sizes={isWide(index) ? "(max-width: 1280px) 100vw, 1280px" : "(max-width: 768px) 100vw, 50vw"} className="object-top" />
                </div>
              </BrowserFrame>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
