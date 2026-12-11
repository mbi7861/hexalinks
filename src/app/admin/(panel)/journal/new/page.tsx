import PostEditor from "@/components/admin/journal/PostEditor";
import { emptyPost } from "@/data/journal";
import { requireAdmin } from "@/lib/server/auth/session";
import { knownTopics } from "@/lib/server/journal-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "New article" };

export default async function NewArticlePage() {
  const admin = await requireAdmin();
  const topics = await knownTopics().catch(() => []);
  return <PostEditor id={null} initial={emptyPost(admin.name)} updatedAt={null} topics={topics} />;
}
