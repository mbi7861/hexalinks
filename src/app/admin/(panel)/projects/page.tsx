import ProjectsManager from "@/components/admin/projects/ProjectsManager";
import { Notice } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth/session";
import { listProjects, type ProjectRecord } from "@/lib/server/projects-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Projects" };

export default async function AdminProjectsPage() {
  await requireAdmin();

  let projects: ProjectRecord[] | null = null;
  try {
    projects = await listProjects();
  } catch (error) {
    console.error("[admin] listing projects failed:", error);
  }

  if (!projects) {
    return (
      <Notice tone="error" title="Couldn't load projects">
        The database didn&apos;t respond. Check the connection and reload.
      </Notice>
    );
  }

  return <ProjectsManager initial={projects} />;
}
