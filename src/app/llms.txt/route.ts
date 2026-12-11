import { buildLlmsTxt } from "@/lib/llms";
import { getPublishedOfferings, getPublishedServicePages } from "@/lib/server/services-repo";
import { getPublishedProjects } from "@/lib/server/projects-repo";
import { getPublishedPosts } from "@/lib/server/journal-repo";
import { getIndustriesSection, getProcessSection, getStackSection, getTeamSection } from "@/lib/server/sections-repo";

export const dynamic = "force-static";
export const revalidate = 300;

export async function GET() {
  const [offerings, industries, process, team, stack] = await Promise.all([
    getPublishedOfferings(),
    getIndustriesSection(),
    getProcessSection(),
    getTeamSection(),
    getStackSection(),
  ]);
  const [projects, articles, servicePages] = await Promise.all([getPublishedProjects(), getPublishedPosts(), getPublishedServicePages()]);
  const llms = buildLlmsTxt({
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
  return new Response(llms, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
