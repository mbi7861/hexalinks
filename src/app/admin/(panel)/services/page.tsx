import ServicesManager from "@/components/admin/ServicesManager";
import { Notice } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth/session";
import { listServices, type ServiceRecord } from "@/lib/server/services-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Services" };

export default async function AdminServicesPage() {
  await requireAdmin();

  let services: ServiceRecord[] | null = null;
  try {
    services = await listServices();
  } catch (error) {
    console.error("[admin] listing services failed:", error);
  }

  if (!services) {
    return (
      <Notice tone="error" title="Couldn't load services">
        The database didn&apos;t respond. Check the connection and reload.
      </Notice>
    );
  }

  return <ServicesManager initial={services} />;
}
