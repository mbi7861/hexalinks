import ProjectEditor from "@/components/admin/projects/ProjectEditor";
import { emptyProject } from "@/data/portfolio";
import { requireAdmin } from "@/lib/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireAdmin();
  return <ProjectEditor id={null} initial={emptyProject()} updatedAt={null} />;
}
