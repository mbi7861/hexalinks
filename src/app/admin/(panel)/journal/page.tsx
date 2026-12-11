import JournalManager from "@/components/admin/journal/JournalManager";
import { Notice } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth/session";
import { listPosts, type PostListItem } from "@/lib/server/journal-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Journal" };

export default async function AdminJournalPage() {
  await requireAdmin();

  let posts: PostListItem[] | null = null;
  try {
    posts = await listPosts();
  } catch (error) {
    console.error("[admin] listing articles failed:", error);
  }

  if (!posts) {
    return (
      <Notice tone="error" title="Couldn't load articles">
        The database didn&apos;t respond. Check the connection and reload.
      </Notice>
    );
  }

  return <JournalManager initial={posts} />;
}
