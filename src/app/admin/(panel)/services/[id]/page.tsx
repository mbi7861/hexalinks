import { notFound } from "next/navigation";
import ServiceEditor from "@/components/admin/ServiceEditor";
import { requireAdmin } from "@/lib/server/auth/session";
import { NotFoundError, getService, listServices } from "@/lib/server/services-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit service" };

export default async function EditServicePage({ params }: { params: { id: string } }) {
  await requireAdmin();

  try {
    const [service, all] = await Promise.all([getService(params.id), listServices()]);
    const position = all.filter((item) => item.published).findIndex((item) => item.id === service.id) + 1;

    return (
      <ServiceEditor
        id={service.id}
        position={position > 0 ? position : all.findIndex((item) => item.id === service.id) + 1}
        initial={{
          title: service.title,
          description: service.description,
          glyph: service.glyph,
          tags: service.tags,
          href: service.href,
          published: service.published,
        }}
      />
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
