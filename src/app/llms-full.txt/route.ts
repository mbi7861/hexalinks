import { buildLlmsTxt } from "@/lib/llms";
import { postToMarkdown, projectToMarkdown } from "@/lib/markdown";
import { getPublishedOfferings, getPublishedServicePages } from "@/lib/server/services-repo";
import { getPublishedProjects } from "@/lib/server/projects-repo";
import { getPublishedPosts } from "@/lib/server/journal-repo";
import { getIndustriesSection, getProcessSection, getStackSection, getTeamSection } from "@/lib/server/sections-repo";

export const dynamic = "force-static";
export const revalidate = 300;

/** /llms-full.txt — /llms.txt followed by every case study and Journal article in full. */
export async function GET() {
  const [offerings, industries, process, team, stack] = await Promise.all([
    getPublishedOfferings(),
    getIndustriesSection(),
    getProcessSection(),
    getTeamSection(),
    getStackSection(),
  ]);
  const [projects, articles, servicePages] = await Promise.all([getPublishedProjects(), getPublishedPosts(), getPublishedServicePages()]);
  const index = buildLlmsTxt({
    offerings,
    industries: industries.industries,
    stages: process.stages,
    teamMembers: team.members,
    capabilities: stack.capabilities,
    technologies: stack.technologies,
    projects,
    articles,
    servicePages,
  });
  // Demote each document's headings one level so they nest under the section
  // (outside code fences, where "# " is a comment).
  const nest = (markdown: string) =>
    markdown
      .split(/(^```[\s\S]*?^```)/m)
      .map((part, i) => (i % 2 ? part : part.replace(/^(#+) /gm, "#$1 ")))
      .join("");
  const parts = [
    index,
    ...(projects.length ? ["## Case studies (full text)", ...projects.map((project) => nest(projectToMarkdown(project)))] : []),
    ...(articles.length ? ["## Journal articles (full text)", ...articles.map((post) => nest(postToMarkdown(post)))] : []),
  ];
  return new Response(parts.join("\n\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
