"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/server/auth/session";
import { logActivity } from "@/lib/server/activity";
import { saveSection, sectionSchema, sectionTag } from "@/lib/server/sections-repo";
import { SECTIONS, isSectionKey } from "@/lib/sections";
import { issueMap, type ActionResult } from "@/lib/validation/admin";

/** Saves one editable page section (AI, How we work, Industries). */
export async function saveSectionAction(key: unknown, input: unknown): Promise<ActionResult<{ updatedAt: string }>> {
  const admin = await requireAdmin();
  if (!isSectionKey(key)) return { ok: false, message: "Unknown section." };

  const parsed = sectionSchema(key).safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some fields need attention.", errors: issueMap(parsed.error) };
  }

  try {
    const updatedAt = await saveSection(key, parsed.data, admin.email);
    await logActivity(admin.email, `Updated ${SECTIONS[key].title}`, parsed.data.published ? "Live" : "Hidden");
    revalidateTag(sectionTag(key));
    for (const path of SECTIONS[key].paths) revalidatePath(path);
    if (SECTIONS[key].layout) revalidatePath("/", "layout");
    revalidatePath("/admin", "layout");
    return {
      ok: true,
      message: parsed.data.published ? "Saved and live on the site." : "Saved. The section is hidden on the site.",
      data: { updatedAt: updatedAt.toISOString() },
    };
  } catch (error) {
    console.error(`[admin/sections] saving "${key}" failed:`, error);
    return { ok: false, message: "Couldn't save. Try again." };
  }
}
