import { notFound } from "next/navigation";
import ProjectEditor from "@/components/admin/projects/ProjectEditor";
import { requireAdmin } from "@/lib/server/auth/session";
import { ProjectError, getProjectRecord } from "@/lib/server/projects-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: { params: { id: string } }) {
  await requireAdmin();

  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, order, updatedAt, updatedBy, ...project } = await getProjectRecord(params.id);
    return <ProjectEditor id={id} initial={project} updatedAt={updatedAt} />;
  } catch (error) {
    if (error instanceof ProjectError) notFound();
    throw error;
  }
}
