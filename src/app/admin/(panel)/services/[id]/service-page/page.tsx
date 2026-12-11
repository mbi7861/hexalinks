import { notFound } from "next/navigation";
import ServicePageEditor from "@/components/admin/ServicePageEditor";
import { emptyServicePage } from "@/data/offerings";
import { requireAdmin } from "@/lib/server/auth/session";
import { listPosts } from "@/lib/server/journal-repo";
import { listProjects } from "@/lib/server/projects-repo";
import { NotFoundError, getServicePageRecord } from "@/lib/server/services-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Service page" };

export default async function EditServicePagePage({ params }: { params: { id: string } }) {
  await requireAdmin();

  try {
    const [{ service, page, editedAt }, projects, posts] = await Promise.all([getServicePageRecord(params.id), listProjects(), listPosts()]);

    return (
      <ServicePageEditor
        id={service.id}
        service={{ title: service.title, published: service.published, tags: service.tags }}
        initial={page ?? emptyServicePage(service)}
        editedAt={editedAt}
        projects={projects.map((project) => ({ slug: project.slug, title: project.title, live: project.published }))}
        posts={posts.map((post) => ({ slug: post.slug, title: post.title, live: post.published }))}
      />
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
