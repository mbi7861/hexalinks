import { notFound } from "next/navigation";
import PostEditor from "@/components/admin/journal/PostEditor";
import { requireAdmin } from "@/lib/server/auth/session";
import { PostError, getPostRecord, knownTopics } from "@/lib/server/journal-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit article" };

export default async function EditArticlePage({ params }: { params: { id: string } }) {
  await requireAdmin();

  try {
    const [record, topics] = await Promise.all([getPostRecord(params.id), knownTopics().catch(() => [])]);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, createdAt, updatedAt, ...post } = record;
    return <PostEditor id={id} initial={post} updatedAt={updatedAt} topics={topics} />;
  } catch (error) {
    if (error instanceof PostError) notFound();
    throw error;
  }
}
