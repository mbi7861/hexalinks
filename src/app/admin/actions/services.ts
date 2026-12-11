"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/server/auth/session";
import { logActivity } from "@/lib/server/activity";
import { notifyIndexNow } from "@/lib/server/indexnow";
import {
  ConflictError,
  DuplicateError,
  NotFoundError,
  SERVICES_TAG,
  createService,
  deleteService,
  reorderServices,
  saveServicePage,
  setServicePublished,
  updateService,
} from "@/lib/server/services-repo";
import { fieldErrors, issueMap, serviceInputSchema, servicePageSchema, type ActionResult } from "@/lib/validation/admin";

/** Every page that renders services (the service pages and the organisation schema in the root layout included), plus the admin screens. */
function refreshSite() {
  revalidateTag(SERVICES_TAG);
  for (const path of ["/", "/services", "/about", "/llms.txt", "/sitemap.xml"]) revalidatePath(path);
  revalidatePath("/services/[slug]", "page");
  revalidatePath("/admin", "layout");
}

function failure(error: unknown, fallback: string): ActionResult<never> {
  if (error instanceof NotFoundError || error instanceof DuplicateError || error instanceof ConflictError) {
    return { ok: false, message: error.message };
  }
  console.error("[admin/services]", error);
  return { ok: false, message: fallback };
}

export async function saveServiceAction(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (id !== null && typeof id !== "string") return { ok: false, message: "Invalid service." };

  const parsed = serviceInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some fields need attention.", errors: fieldErrors(parsed.error) };
  }

  try {
    const record = id
      ? await updateService(id, parsed.data, admin.email)
      : await createService(parsed.data, admin.email);
    await logActivity(admin.email, id ? "Updated service" : "Created service", record.title);
    refreshSite();
    if (record.published) await notifyIndexNow(["/services"]);
    return { ok: true, message: id ? "Changes saved and live." : "Service created.", data: { id: record.id } };
  } catch (error) {
    return failure(error, "Couldn't save the service. Try again.");
  }
}

export async function saveServicePageAction(id: string, input: unknown): Promise<ActionResult<{ updatedAt: string }>> {
  const admin = await requireAdmin();
  if (typeof id !== "string") return { ok: false, message: "Invalid service." };

  const parsed = servicePageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some fields need attention.", errors: issueMap(parsed.error) };
  }

  try {
    const { service, editedAt } = await saveServicePage(id, parsed.data, admin.email);
    await logActivity(admin.email, "Updated service page", service.title);
    refreshSite();
    const live = parsed.data.published && service.published;
    if (live) await notifyIndexNow([`/services/${parsed.data.slug}`, "/services"]);
    return {
      ok: true,
      message: live ? "Saved — the page is live." : parsed.data.published ? "Saved. The page goes live when the service itself is shown." : "Saved as hidden.",
      data: { updatedAt: editedAt.toISOString() },
    };
  } catch (error) {
    return failure(error, "Couldn't save the service page. Try again.");
  }
}

export async function setServicePublishedAction(id: string, published: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (typeof id !== "string" || typeof published !== "boolean") return { ok: false, message: "Invalid request." };

  try {
    const record = await setServicePublished(id, published, admin.email);
    await logActivity(admin.email, published ? "Published service" : "Unpublished service", record.title);
    refreshSite();
    await notifyIndexNow(["/services"]);
    return { ok: true, message: published ? `“${record.title}” is live.` : `“${record.title}” is hidden from the site.` };
  } catch (error) {
    return failure(error, "Couldn't update visibility. Try again.");
  }
}

export async function deleteServiceAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (typeof id !== "string") return { ok: false, message: "Invalid service." };

  try {
    const record = await deleteService(id);
    await logActivity(admin.email, "Deleted service", record.title);
    refreshSite();
    if (record.published) await notifyIndexNow(["/services"]);
    return { ok: true, message: `“${record.title}” deleted.` };
  } catch (error) {
    return failure(error, "Couldn't delete the service. Try again.");
  }
}

export async function reorderServicesAction(ids: string[]): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!Array.isArray(ids) || ids.length > 200 || !ids.every((value) => typeof value === "string")) {
    return { ok: false, message: "Invalid order." };
  }

  try {
    await reorderServices(ids, admin.email);
    await logActivity(admin.email, "Reordered services", `${ids.length} services`);
    refreshSite();
    return { ok: true, message: "New order is live." };
  } catch (error) {
    return failure(error, "Couldn't save the order. Try again.");
  }
}
