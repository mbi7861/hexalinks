import { projectPath } from "@/data/portfolio";
import { markdownResponse, projectToMarkdown } from "@/lib/markdown";
import { getPublishedProject, getPublishedProjects } from "@/lib/server/projects-repo";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getPublishedProjects()).map((project) => ({ slug: project.slug }));
}

/** The case study as Markdown, for AI agents (linked from the page as rel="alternate"). */
export async function GET(_request: Request, { params }: { params: { slug: string } }) {
  const found = await getPublishedProject(params.slug);
  if (!found) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return markdownResponse(projectToMarkdown(found.project), projectPath(found.project.slug));
}
