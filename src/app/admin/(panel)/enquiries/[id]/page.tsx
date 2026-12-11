import { notFound } from "next/navigation";
import EnquiryDetail from "@/components/admin/enquiries/EnquiryDetail";
import { requireAdmin } from "@/lib/server/auth/session";
import { EnquiryError, openEnquiry } from "@/lib/server/enquiries-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Enquiry" };

export default async function AdminEnquiryPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  try {
    // Opening a new enquiry marks it read.
    return <EnquiryDetail enquiry={await openEnquiry(params.id)} />;
  } catch (error) {
    if (error instanceof EnquiryError) notFound();
    throw error;
  }
}
