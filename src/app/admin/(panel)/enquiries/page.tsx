import EnquiriesInbox from "@/components/admin/enquiries/EnquiriesInbox";
import { Notice } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth/session";
import { enquiryCounts, listEnquiries, type EnquiryView } from "@/lib/server/enquiries-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Enquiries" };

const VIEWS: EnquiryView[] = ["new", "all", "flagged", "archived"];

export default async function AdminEnquiriesPage({ searchParams }: { searchParams: { view?: string } }) {
  await requireAdmin();
  const view = VIEWS.includes(searchParams.view as EnquiryView) ? (searchParams.view as EnquiryView) : "new";

  try {
    const [enquiries, counts] = await Promise.all([listEnquiries(view), enquiryCounts()]);
    return <EnquiriesInbox view={view} enquiries={enquiries} counts={counts} />;
  } catch (error) {
    console.error("[admin] loading enquiries failed:", error);
    return (
      <Notice tone="error" title="Couldn't load enquiries">
        The database didn&apos;t respond. Check the connection and reload.
      </Notice>
    );
  }
}
