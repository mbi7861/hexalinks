import ServiceEditor from "@/components/admin/ServiceEditor";
import { requireAdmin } from "@/lib/server/auth/session";
import { serviceCounts } from "@/lib/server/services-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "New service" };

export default async function NewServicePage() {
  await requireAdmin();
  const counts = await serviceCounts().catch(() => null);

  return (
    <ServiceEditor
      id={null}
      position={(counts?.published ?? 0) + 1}
      initial={{ title: "", description: "", glyph: "neural", tags: [], href: "", published: true }}
    />
  );
}
