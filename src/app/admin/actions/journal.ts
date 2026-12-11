"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/server/auth/session";
import { logActivity } from "@/lib/server/activity";
import { notifyIndexNow } from "@/lib/server/indexnow";
import { postPath } from "@/data/journal";
import { JOURNAL_TAG, PostError, createPost, deletePost, setPostFlags, updatePost } from "@/lib/server/journal-repo";
import { issueMap, postSchema, type ActionResult } from "@/lib/validation/admin";

function refreshSite() {
  revalidateTag(JOURNAL_TAG);
  for (const path of ["/blog", "/llms.txt", "/sitemap.xml"]) revalidatePath(path);
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/admin", "layout");
}

function failure(error: unknown, fallback: string): { ok: false; message: string } {
  if (error instanceof PostError) return { ok: false, message: error.message };
  console.error("[admin/journal]", error);
  return { ok: false, message: fallback };
}

const validId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);

export async function savePostAction(id: string | null, input: unknown): Promise<ActionResult<{ id: string; updatedAt: string; slug: string }>> {
  const admin = await requireAdmin();
  if (id !== null && !validId(id)) return { ok: false, message: "Invalid article." };

  const parsed = postSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Some fields need attention.", errors: issueMap(parsed.error) };

  try {
    const record = id ? await updatePost(id, parsed.data, admin.email) : await createPost(parsed.data, admin.email);
    await logActivity(admin.email, id ? "Updated article" : "Created article", record.title);
    refreshSite();
    const scheduled = record.published && record.publishedAt > new Date().toISOString().slice(0, 10);
    if (record.published && !scheduled) await notifyIndexNow([postPath(record.slug), "/blog"]);
    return {
      ok: true,
      message: !record.published ? "Saved as a draft." : scheduled ? `Scheduled — goes live on ${record.publishedAt}.` : "Saved and live.",
      data: { id: record.id, updatedAt: record.updatedAt, slug: record.slug },
    };
  } catch (error) {
    return failure(error, "Couldn't save the article. Try again.");
  }
}

export async function setPostFlagAction(id: string, flag: "published" | "featured", value: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!validId(id) || (flag !== "published" && flag !== "featured") || typeof value !== "boolean") return { ok: false, message: "Invalid request." };
  try {
    const record = await setPostFlags(id, { [flag]: value }, admin.email);
    await logActivity(admin.email, flag === "published" ? (value ? "Published article" : "Unpublished article") : value ? "Featured article" : "Unfeatured article", record.title);
    refreshSite();
    if (flag === "published") await notifyIndexNow([postPath(record.slug), "/blog"]);
    return {
      ok: true,
      message: flag === "published" ? (value ? `“${record.title}” is published.` : `“${record.title}” is a draft again.`) : value ? `“${record.title}” is featured.` : `“${record.title}” is no longer featured.`,
    };
  } catch (error) {
    return failure(error, "Couldn't update the article. Try again.");
  }
}

export async function deletePostAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!validId(id)) return { ok: false, message: "Invalid article." };
  try {
    const record = await deletePost(id);
    await logActivity(admin.email, "Deleted article", record.title);
    refreshSite();
    if (record.published) await notifyIndexNow([postPath(record.slug), "/blog"]);
    return { ok: true, message: `“${record.title}” deleted.` };
  } catch (error) {
    return failure(error, "Couldn't delete the article. Try again.");
  }
}
