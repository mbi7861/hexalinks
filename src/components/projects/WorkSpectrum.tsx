"use client";

import Link from "next/link";
import { useRef } from "react";
import SectionIntro from "@/components/experience/SectionIntro";
import CountUp from "@/components/motion/CountUp";
import { PROJECT_CATEGORIES, PROJECT_CATEGORY_SHORT, projectPath, type Project } from "@/data/portfolio";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

interface Domain {
  name: string;
  count: number;
  /** The case studies on this platform. */
  kinds: { title: string; href: string }[];
}

/**
 * What the listed work spans: each platform (Mobile, Web, AI) with its project
 * count and names. Platforms with no projects are left out rather than shown
 * at 00. Derived, never claimed.
 */
function domainsFromWork(projects: Project[]): Domain[] {
  return PROJECT_CATEGORIES.map((category) => {
    const matching = projects.filter((project) => project.category === category);
    return { name: PROJECT_CATEGORY_SHORT[category], count: matching.length, kinds: matching.map((project) => ({ title: project.title, href: projectPath(project.slug) })) };
  })
    .filter((domain) => domain.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** ["Mobile", "Web"] → ["Across mobile", "and web platforms."] */
function spectrumLines(names: string[]): string[] {
  const words = names.map((name) => (name === "AI" ? name : name.toLowerCase()));
  if (words.length < 2) return ["Across", `${words[0]} platforms.`];
  return [`Across ${words.slice(0, -1).join(", ")}`, `and ${words[words.length - 1]} platforms.`];
}

export default function WorkSpectrum({ projects }: { projects: Project[] }) {
  const rootRef = useRef<HTMLElement>(null);
  const domains = domainsFromWork(projects);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.utils.toArray<HTMLElement>("[data-domain-row]").forEach((row, i) => {
          gsap.fromTo(
            row.querySelector("[data-domain-name]"),
            { xPercent: i % 2 === 0 ? -12 : 12, opacity: 0.15 },
            {
              xPercent: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: { trigger: row, start: "top 95%", end: "top 55%", scrub: 0.6 },
            }
          );
          gsap.from(row.querySelector("[data-domain-rule]"), {
            scaleX: 0,
            transformOrigin: "left center",
            duration: 1.4,
            scrollTrigger: { trigger: row, start: "top 90%", once: true },
          });
        });
      });
    },
    { scope: rootRef }
  );

  if (domains.length === 0) return null;

  return (
    <section ref={rootRef} className="relative py-section" aria-labelledby="spectrum-heading">
      <div className="mx-auto max-w-shell px-gutter">
        <SectionIntro
          id="spectrum-heading"
          eyebrow="Range"
          lines={spectrumLines(domains.map((domain) => domain.name))}
          description="Grouped from the projects above — how many sit on each platform, and which products they are."
        />

        <ul className="mt-16">
          {domains.map((domain) => (
            <li key={domain.name} data-domain-row className="relative py-7 md:py-9">
              <span data-domain-rule aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-line" />
              <div className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
                <div className="flex items-baseline gap-5 overflow-hidden md:gap-8">
                  <span className="text-eyebrow tabular-nums text-brand">
                    <CountUp value={domain.count} pad={2} />
                  </span>
                  <h3
                    data-domain-name
                    className="text-[clamp(2.75rem,8vw,7.5rem)] font-medium leading-[0.95] tracking-[-0.05em] text-ink"
                  >
                    {domain.name}
                  </h3>
                </div>
                <ul className="flex flex-wrap gap-2 md:justify-end">
                  {domain.kinds.map((kind) => (
                    <li key={kind.href}>
                      <Link href={kind.href} className="block rounded-full border border-line bg-white/70 px-3.5 py-1.5 text-[0.8125rem] text-ink-dim transition-colors hover:border-brand/40 hover:text-brand-deep">
                        {kind.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
