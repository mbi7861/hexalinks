import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import CaseStudyClosing from "@/components/portfolio/CaseStudyClosing";
import CaseStudyHero from "@/components/portfolio/CaseStudyHero";
import CaseStudyProcess from "@/components/portfolio/CaseStudyProcess";
import CaseStudyScreens from "@/components/portfolio/CaseStudyScreens";
import CaseStudyStory from "@/components/portfolio/CaseStudyStory";
import CaseStudyBuildNotes from "@/components/portfolio/CaseStudyBuildNotes";
import HomeCTA from "@/components/home/HomeCTA";
import { CATEGORY_SERVICE_ANCHOR, PROJECT_CATEGORY_LABELS, projectPath } from "@/data/portfolio";
import { offeringAnchor } from "@/data/offerings";
import { toSummary } from "@/data/journal";
import { createMetadata } from "@/lib/metadata";
import { absoluteUrl, clipDescription, fitTitle, projectSchemaNode, schemaGraph, webPageSchema } from "@/lib/seo";
import { getPublishedProject, getPublishedProjects } from "@/lib/server/projects-repo";
import { getPublishedOfferings } from "@/lib/server/services-repo";
import { getPublishedPosts } from "@/lib/server/journal-repo";

export const revalidate = 300;

interface Props {
  params: { slug: string };
}

export async function generateStaticParams() {
  return (await getPublishedProjects()).map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props) {
  const found = await getPublishedProject(params.slug);
  if (!found) return {};
  const { project } = found;
  return createMetadata({
    absoluteTitle: fitTitle(`${project.title}: ${project.tagline}`),
    description: clipDescription(project.summary),
    path: projectPath(project.slug),
    markdownPath: `${projectPath(project.slug)}/md`,
    image: { url: project.cover.src.startsWith("/") ? absoluteUrl(project.cover.src) : project.cover.src, alt: project.cover.alt },
  });
}

export default async function CaseStudyPage({ params }: Props) {
  const [found, offerings, posts] = await Promise.all([getPublishedProject(params.slug), getPublishedOfferings(), getPublishedPosts()]);
  if (!found) notFound();
  const { project, next } = found;
  const path = projectPath(project.slug);
  // The service this project belongs to, on its own page when that's published.
  const serviceHref = offerings.find((offering) => offering.page && offeringAnchor(offering.title) === CATEGORY_SERVICE_ANCHOR[project.category])?.page;
  // Articles that link to this case study are its build notes.
  const linksHere = new RegExp(`/portfolio/${project.slug}(?![\\w-])`);
  const buildNotes = posts.filter((post) => linksHere.test(JSON.stringify(post.blocks))).slice(0, 3).map(toSummary);

  return (
    <main data-surface="brand" className="relative overflow-x-clip text-ink">
      <JsonLd
        data={schemaGraph(
          ...webPageSchema({
            path,
            name: `${project.title} — ${PROJECT_CATEGORY_LABELS[project.category]}`,
            description: project.summary,
            crumbs: [
              { name: "Work", path: "/projects" },
              { name: project.title, path },
            ],
            image: project.cover.src,
            mainEntityId: `${absoluteUrl(path)}#project`,
          }),
          projectSchemaNode(project)
        )}
      />
      <CaseStudyHero project={project} serviceHref={serviceHref} />
      <CaseStudyStory project={project} />
      <CaseStudyProcess project={project} />
      <CaseStudyScreens project={project} />
      <CaseStudyBuildNotes title={project.title} posts={buildNotes} />
      <CaseStudyClosing project={project} next={next} />
      <HomeCTA />
    </main>
  );
}
