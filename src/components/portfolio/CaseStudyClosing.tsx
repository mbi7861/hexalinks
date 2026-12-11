"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { BrowserFrame, FramedImage, PhoneFrame, ProjectVideo, optimizable } from "./Media";
import { ATTRIBUTION_LABELS, PROJECT_CATEGORY_LABELS, projectPath, type Project } from "@/data/portfolio";
import { initialsOf } from "@/data/team";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/**
 * The end of a case study: the video with its story, the quote from the
 * person on the team who built it (labelled "From the team"), the attribution
 * note, and the next project.
 */
export default function CaseStudyClosing({ project, next }: { project: Project; next: Project | null }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const showcaseTitle = project.showcase?.title ?? "See it in motion";
  const showcaseBody = project.showcase?.body ?? project.summary;
  const portrait = project.showcase ? project.showcase.orientation === "portrait" : project.category === "mobile";

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo(
          "[data-closing-fade]",
          { opacity: 0, y: 32 },
          { opacity: 1, y: 0, duration: 1.1, stagger: 0.1, ease: "nx.expo", scrollTrigger: { trigger: "[data-closing-fade]", start: "top 85%", once: true } }
        );
        gsap.utils.toArray<HTMLElement>("[data-quote-word]").forEach((word, index) => {
          gsap.fromTo(word, { opacity: 0.12 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: "[data-quote]", start: `top ${80 - index * 0.8}%`, end: "bottom 60%", scrub: true } });
        });
        gsap.fromTo(
          "[data-next-cover]",
          { clipPath: "inset(0% 0% 0% 100% round 1.25rem)" },
          { clipPath: "inset(0% 0% 0% 0% round 1.25rem)", duration: 1.4, ease: "nx.expo", scrollTrigger: { trigger: "[data-next]", start: "top 80%", once: true } }
        );
      });
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef}>
      {project.video && (
        <section aria-labelledby="case-showcase" className="relative py-section">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />
          <div className="mx-auto grid max-w-shell items-center gap-12 px-gutter lg:grid-cols-12 lg:gap-16">
            <div className={portrait ? "order-2 lg:order-1 lg:col-span-6" : "lg:col-span-12"}>
              <p data-closing-fade className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
                <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
                In motion
              </p>
              <h2 id="case-showcase" data-closing-fade className="mt-6 max-w-[20ch] text-display-sm text-ink">
                {showcaseTitle}
              </h2>
              <p data-closing-fade className="mt-6 max-w-[56ch] text-lead text-ink-dim">
                {showcaseBody}
              </p>
            </div>
            <div data-closing-fade className={portrait ? "order-1 flex justify-center lg:order-2 lg:col-span-6" : "lg:col-span-12"}>
              {portrait ? (
                <PhoneFrame className="w-[16rem] md:w-[19rem]">
                  <ProjectVideo url={project.video} title={project.title} poster={project.cover.src} />
                </PhoneFrame>
              ) : (
                <BrowserFrame label={project.title}>
                  <div className="relative aspect-video bg-ink">
                    <ProjectVideo url={project.video} title={project.title} poster={project.cover.src} />
                  </div>
                </BrowserFrame>
              )}
            </div>
          </div>
        </section>
      )}

      {project.testimonial && (
        <section aria-labelledby="case-quote" className="relative py-section">
          <div className="mx-auto max-w-shell px-gutter">
            <figure data-quote className="mx-auto max-w-5xl">
              {/* Visible, so the quote isn't mistaken for a client testimonial. */}
              <p id="case-quote" className="mb-8 flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
                <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
                From the team
              </p>
              <span aria-hidden="true" className="block bg-gradient-to-b from-brand to-brand/10 bg-clip-text text-[6rem] font-medium leading-[0.6] text-transparent">
                “
              </span>
              <blockquote className="mt-4 text-[clamp(1.5rem,3.2vw,2.75rem)] font-medium leading-[1.25] tracking-[-0.03em] text-ink">
                {project.testimonial.quote.split(" ").map((word, index) => (
                  <span key={index} data-quote-word>
                    {word}{" "}
                  </span>
                ))}
              </blockquote>
              <figcaption data-closing-fade className="mt-10 flex items-center gap-4">
                <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-paper-2 text-[0.9375rem] font-medium text-brand-deep">
                  {project.testimonial.photo ? (
                    <Image src={project.testimonial.photo} alt="" fill unoptimized={!optimizable(project.testimonial.photo)} sizes="56px" className="object-cover" />
                  ) : (
                    initialsOf(project.testimonial.name)
                  )}
                </span>
                <span>
                  <span className="block text-[1rem] font-medium text-ink">{project.testimonial.name}</span>
                  {project.testimonial.role && <span className="block text-[0.875rem] text-ink-dim">{project.testimonial.role}</span>}
                </span>
              </figcaption>
            </figure>
          </div>
        </section>
      )}

      {project.attribution === "team" && (
        <div className="mx-auto max-w-shell px-gutter">
          <p className="max-w-[72ch] border-l border-line pl-5 text-[0.875rem] leading-[1.65] text-ink-faint">
            Attribution: {ATTRIBUTION_LABELS.team.toLowerCase()} — built by people now on the Hexalinks team, before or independently of
            Hexalinks. It isn&apos;t presented as a Hexalinks client engagement, and no client outcomes are claimed on anyone&apos;s behalf.
          </p>
        </div>
      )}

      {next && (
        <section data-next aria-label="Next project" className="relative py-section">
          <div className="mx-auto max-w-shell px-gutter">
            <Link href={projectPath(next.slug)} className="group relative grid items-center gap-8 border-t border-line pt-10 md:grid-cols-12">
              <div className="md:col-span-6">
                <p className="text-eyebrow uppercase text-ink-faint">Next project</p>
                <p className="mt-4 text-[clamp(2.5rem,6vw,5.5rem)] font-medium leading-[0.95] tracking-[-0.05em] text-ink transition-colors duration-500 group-hover:text-brand-deep">
                  {next.title}
                </p>
                <p className="mt-4 text-[0.9375rem] text-ink-dim">
                  {PROJECT_CATEGORY_LABELS[next.category]} · {next.tagline}
                </p>
                <span className="mt-8 inline-flex items-center gap-3 text-[0.9375rem] font-medium text-ink">
                  View case study
                  <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition-all duration-500 ease-out-expo group-hover:translate-x-1 group-hover:border-transparent group-hover:bg-brand-deep group-hover:text-white">
                    →
                  </span>
                </span>
              </div>
              <div data-next-cover className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] border border-line bg-paper-2 md:col-span-6">
                <FramedImage
                  image={next.cover}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  backdropClassName="transition-transform duration-[1200ms] ease-out-expo group-hover:scale-110"
                  subjectClassName="transition-transform duration-[1200ms] ease-out-expo group-hover:-translate-y-1"
                />
              </div>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
