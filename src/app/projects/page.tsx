import { notFound } from "next/navigation";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { createMetadata } from "@/lib/metadata";
import { schemaGraph, webPageSchema, workSchema } from "@/lib/seo";
import PageHero from "@/components/experience/PageHero";
import MagneticButton from "@/components/motion/MagneticButton";
import WorkGallery from "@/components/projects/WorkGallery";
import WorkSpectrum from "@/components/projects/WorkSpectrum";
import HomeCTA from "@/components/home/HomeCTA";
import { PROJECT_CATEGORY_LABELS } from "@/data/portfolio";
import { getPublishedProjects } from "@/lib/server/projects-repo";

const DESCRIPTION =
  "Work by the Hexalinks team.";

export const metadata = createMetadata({
  absoluteTitle: "Our Work | Hexalinks",
  description: DESCRIPTION,
  path: "/projects",
});

export const revalidate = 300;

export default async function WorkPage() {
  const projects = await getPublishedProjects();
  // Hidden until Hexalinks publishes its own work.
  if (projects.length === 0) notFound();
  const allWorkIsTeamExperience = projects.every((project) => project.attribution === "team");
  const platforms = Array.from(new Set(projects.map((project) => PROJECT_CATEGORY_LABELS[project.category])));
  const years = projects.map((project) => Number(project.year)).filter(Number.isFinite);
  const span = years.length ? (Math.min(...years) === Math.max(...years) ? String(years[0]) : `${Math.min(...years)}–${Math.max(...years)}`) : "—";

  return (
    <main data-surface="brand" className="relative overflow-x-clip text-ink">
      <JsonLd data={schemaGraph(...webPageSchema({ path: "/projects", name: "Work", description: DESCRIPTION, type: "CollectionPage", crumbs: [{ name: "Work", path: "/projects" }] }), workSchema(projects))} />
      <PageHero
        id="work-hero-heading"
        eyebrow={allWorkIsTeamExperience ? "Work · Team experience" : "Work"}
        lines={
          allWorkIsTeamExperience
            ? [
                "Work by",
                <>
                  the people on <span className="nx-gradient-text">the team.</span>
                </>,
              ]
            : [
                "Selected",
                <>
                  <span className="nx-gradient-text">work.</span>
                </>,
              ]
        }
        lead={
          allWorkIsTeamExperience
            ? `Work by people now on the Hexalinks team, before or independently of Hexalinks — shown as the experience behind the company, not as client engagements.`
            : "Selected work from the Hexalinks team."
        }
        facts={[
          { term: "Products", detail: String(projects.length).padStart(2, "0") },
          { term: "Platforms", detail: platforms.join(" · ") || "—" },
          { term: "Years", detail: span },
          { term: "Attribution", detail: allWorkIsTeamExperience ? "Team experience" : "Hexalinks" },
        ]}
      >
        <MagneticButton>
          <Link href="#reel" className="nx-cta nx-cta--solid nx-cta--lg">
            <span>Explore the work</span>
            <span className="nx-arrow" aria-hidden="true">↘</span>
          </Link>
        </MagneticButton>
        <MagneticButton>
          <Link href="/contact" className="nx-cta nx-cta--outline nx-cta--lg">
            <span>Get Started</span>
          </Link>
        </MagneticButton>
      </PageHero>

      <WorkGallery projects={projects} />
      <WorkSpectrum projects={projects} />

      {allWorkIsTeamExperience && (
        <div className="mx-auto max-w-shell px-gutter">
          <p className="max-w-[70ch] border-l border-line pl-5 text-[0.875rem] leading-[1.65] text-ink-faint">
            Attribution note: every project on this page is listed as team experience.
            None of them are presented as Hexalinks client work, and no client names,
            outcomes or metrics are claimed on their behalf.
          </p>
        </div>
      )}

      <HomeCTA />
    </main>
  );
}
