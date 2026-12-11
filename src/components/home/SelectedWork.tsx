"use client";

import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import SectionHeader from "./SectionHeader";
import WorkCard from "./WorkCard";
import type { Project } from "@/data/portfolio";

/** Cards on the home page: up to two featured, then four more. */
const FEATURED_MAX = 2;
const REST_MAX = 4;

/**
 * Selected work, laid out editorially: two large featured cards, then a
 * four-up row — so the grid reads as a composition rather than a card dump.
 * Every card opens its case study; the full list lives on the Work page.
 *
 * The heading and the notice derive from the data: if a genuine Hexalinks
 * project is added (attribution "company"), the framing changes on its own.
 */
export default function SelectedWork({ projects }: { projects: Project[] }) {
  const featured = projects.filter((project) => project.featured).slice(0, FEATURED_MAX);
  const rest = projects.filter((project) => !featured.includes(project)).slice(0, REST_MAX);
  const allTeam = projects.every((project) => project.attribution === "team");

  if (projects.length === 0) return null;

  return (
    <section id="work" className="relative scroll-mt-24 py-section" aria-labelledby="work-heading">
      {/* Section is set on a slightly raised surface to separate it from services. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/35" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-px bg-line" />

      <div className="mx-auto max-w-shell px-gutter">
        <SectionHeader
          id="work-heading"
          eyebrow="Work"
          lines={allTeam ? ["Selected team", "experience."] : ["Selected", "work."]}
          description={
            allTeam
              ? `Work by people now on the Hexalinks team, before or independently of Hexalinks — shown as the experience behind the company, not as client engagements.`
              : "Selected work from the Hexalinks team."
          }
          aside={
            <Link href="/projects" className="nx-cta nx-cta--outline">
              <span>All {String(projects.length).padStart(2, "0")} projects</span>
              <span className="nx-arrow" aria-hidden="true">↗</span>
            </Link>
          }
        />

        {featured.length > 0 && (
          <div className="mt-16 grid gap-x-6 gap-y-14 lg:grid-cols-2">
            {featured.map((project, i) => (
              <WorkCard key={project.slug} item={project} index={i} featured />
            ))}
          </div>
        )}

        {rest.length > 0 && (
          <div className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {rest.map((project, i) => (
              <WorkCard key={project.slug} item={project} index={i} />
            ))}
          </div>
        )}

        {allTeam && (
          <Reveal delay={0.1}>
            <p className="mt-14 max-w-[70ch] border-l border-line pl-5 text-[0.875rem] leading-[1.65] text-ink-faint">
              Attribution note: every project above is listed as team experience. None of them are presented as Hexalinks client
              work, and no client names, outcomes or metrics are claimed on their behalf.
            </p>
          </Reveal>
        )}
      </div>
    </section>
  );
}
