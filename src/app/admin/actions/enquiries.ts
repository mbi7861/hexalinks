"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/server/auth/session";
import { logActivity } from "@/lib/server/activity";
import { EnquiryError, deleteEnquiry, setEnquiryStatus } from "@/lib/server/enquiries-repo";
import type { ActionResult } from "@/lib/validation/admin";

const STATUSES = ["new", "read", "archived"] as const;
const validId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);

function failure(error: unknown, fallback: string): { ok: false; message: string } {
  if (error instanceof EnquiryError) return { ok: false, message: error.message };
  console.error("[admin/enquiries]", error);
  return { ok: false, message: fallback };
}

export async function setEnquiryStatusAction(id: string, status: (typeof STATUSES)[number]): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!validId(id) || !STATUSES.includes(status)) return { ok: false, message: "Invalid request." };
  try {
    const record = await setEnquiryStatus(id, status);
    const label = status === "archived" ? "Archived" : status === "new" ? "Marked unread" : "Moved to inbox";
    await logActivity(admin.email, `${label} enquiry`, record.name);
    revalidatePath("/admin", "layout");
    return { ok: true, message: `${label}: ${record.name}.` };
  } catch (error) {
    return failure(error, "Couldn't update the enquiry. Try again.");
  }
}

export async function deleteEnquiryAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!validId(id)) return { ok: false, message: "Invalid request." };
  try {
    const record = await deleteEnquiry(id);
    await logActivity(admin.email, "Deleted enquiry", record.name);
    revalidatePath("/admin", "layout");
    return { ok: true, message: `Enquiry from ${record.name} deleted.` };
  } catch (error) {
    return failure(error, "Couldn't delete the enquiry. Try again.");
  }
}
