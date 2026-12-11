"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/server/auth/session";
import { logActivity } from "@/lib/server/activity";
import { notifyIndexNow } from "@/lib/server/indexnow";
import { projectPath } from "@/data/portfolio";
import {
  PROJECTS_TAG,
  ProjectError,
  createProject,
  deleteProject,
  reorderProjects,
  setProjectFlags,
  updateProject,
} from "@/lib/server/projects-repo";
import { issueMap, projectSchema, type ActionResult } from "@/lib/validation/admin";

/** Every public page that shows projects, plus the admin screens. */
function refreshSite() {
  revalidateTag(PROJECTS_TAG);
  for (const path of ["/", "/projects", "/llms.txt", "/sitemap.xml"]) revalidatePath(path);
  revalidatePath("/portfolio/[slug]", "page");
  revalidatePath("/admin", "layout");
}

function failure(error: unknown, fallback: string): { ok: false; message: string } {
  if (error instanceof ProjectError) return { ok: false, message: error.message };
  console.error("[admin/projects]", error);
  return { ok: false, message: fallback };
}

const validId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);

export async function saveProjectAction(
  id: string | null,
  input: unknown
): Promise<ActionResult<{ id: string; updatedAt: string; slug: string }>> {
  const admin = await requireAdmin();
  if (id !== null && !validId(id)) return { ok: false, message: "Invalid project." };

  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Some fields need attention.", errors: issueMap(parsed.error) };

  try {
    const record = id ? await updateProject(id, parsed.data, admin.email) : await createProject(parsed.data, admin.email);
    await logActivity(admin.email, id ? "Updated project" : "Created project", record.title);
    refreshSite();
    if (record.published) await notifyIndexNow([projectPath(record.slug), "/projects", "/"]);
    return {
      ok: true,
      message: record.published ? "Saved and live." : "Saved as hidden.",
      data: { id: record.id, updatedAt: record.updatedAt, slug: record.slug },
    };
  } catch (error) {
    return failure(error, "Couldn't save the project. Try again.");
  }
}

export async function setProjectFlagAction(id: string, flag: "published" | "featured", value: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!validId(id) || (flag !== "published" && flag !== "featured") || typeof value !== "boolean") {
    return { ok: false, message: "Invalid request." };
  }
  try {
    const record = await setProjectFlags(id, { [flag]: value }, admin.email);
    const action = flag === "published" ? (value ? "Published project" : "Hid project") : value ? "Featured project" : "Unfeatured project";
    await logActivity(admin.email, action, record.title);
    refreshSite();
    if (flag === "published") await notifyIndexNow([projectPath(record.slug), "/projects", "/"]);
    const message =
      flag === "published"
        ? value
          ? `“${record.title}” is live.`
          : `“${record.title}” is hidden from the site.`
        : value
          ? `“${record.title}” is featured on the home page.`
          : `“${record.title}” is no longer featured.`;
    return { ok: true, message };
  } catch (error) {
    return failure(error, "Couldn't update the project. Try again.");
  }
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!validId(id)) return { ok: false, message: "Invalid project." };
  try {
    const record = await deleteProject(id);
    await logActivity(admin.email, "Deleted project", record.title);
    refreshSite();
    if (record.published) await notifyIndexNow([projectPath(record.slug), "/projects", "/"]);
    return { ok: true, message: `“${record.title}” deleted.` };
  } catch (error) {
    return failure(error, "Couldn't delete the project. Try again.");
  }
}

export async function reorderProjectsAction(ids: string[]): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!Array.isArray(ids) || ids.length > 500 || !ids.every(validId)) return { ok: false, message: "Invalid order." };
  try {
    await reorderProjects(ids, admin.email);
    await logActivity(admin.email, "Reordered projects", `${ids.length} projects`);
    refreshSite();
    return { ok: true, message: "New order is live." };
  } catch (error) {
    return failure(error, "Couldn't save the order. Try again.");
  }
}
