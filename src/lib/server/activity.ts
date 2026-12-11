import "server-only";
import { collections } from "@/lib/server/db/collections";

export interface ActivityRecord {
  id: string;
  at: string;
  adminEmail: string;
  action: string;
  target: string;
}

/** Append to the admin activity log. Never throws — logging must not break an action. */
export async function logActivity(adminEmail: string, action: string, target: string): Promise<void> {
  try {
    const { activity } = await collections();
    await activity.insertOne({ at: new Date(), adminEmail, action, target });
  } catch (error) {
    console.error("[activity] failed to record:", error);
  }
}

export async function recentActivity(limit = 12): Promise<ActivityRecord[]> {
  const { activity } = await collections();
  const docs = await activity.find().sort({ at: -1 }).limit(limit).toArray();
  return docs.map((doc) => ({
    id: doc._id.toHexString(),
    at: doc.at.toISOString(),
    adminEmail: doc.adminEmail,
    action: doc.action,
    target: doc.target,
  }));
}
