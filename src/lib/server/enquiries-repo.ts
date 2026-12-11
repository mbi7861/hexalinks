import "server-only";
import { ObjectId, type Filter, type WithId } from "mongodb";
import { collections, type EnquiryDoc, type EnquiryStatus } from "@/lib/server/db/collections";

export type EnquiryView = "new" | "all" | "flagged" | "archived";

export interface EnquiryRecord extends Omit<EnquiryDoc, "createdAt" | "updatedAt" | "readAt" | "delivery"> {
  id: string;
  createdAt: string;
  readAt: string | null;
  delivery: { emailed: boolean; error?: string; at: string | null };
}

export class EnquiryError extends Error {}

const toRecord = (doc: WithId<EnquiryDoc>): EnquiryRecord => ({
  id: doc._id.toHexString(),
  name: doc.name,
  email: doc.email,
  company: doc.company,
  phone: doc.phone,
  services: doc.services,
  budget: doc.budget,
  message: doc.message,
  visitor: doc.visitor,
  flagged: doc.flagged,
  status: doc.status,
  delivery: { emailed: doc.delivery.emailed, error: doc.delivery.error, at: doc.delivery.at?.toISOString() ?? null },
  createdAt: doc.createdAt.toISOString(),
  readAt: doc.readAt?.toISOString() ?? null,
});

function parseId(id: string): ObjectId {
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) throw new EnquiryError("Enquiry not found.");
  return new ObjectId(id);
}

const VIEW_FILTERS: Record<EnquiryView, Filter<EnquiryDoc>> = {
  new: { status: "new" },
  all: { status: { $ne: "archived" } },
  flagged: { flagged: true, status: { $ne: "archived" } },
  archived: { status: "archived" },
};

/* ─────────────────────────────── Contact form ────────────────────────────── */

export async function saveEnquiry(input: Omit<EnquiryDoc, "status" | "delivery" | "createdAt" | "updatedAt">): Promise<string> {
  const { enquiries } = await collections();
  const now = new Date();
  const { insertedId } = await enquiries.insertOne({ ...input, status: "new", delivery: { emailed: false }, createdAt: now, updatedAt: now });
  return insertedId.toHexString();
}

export async function recordDelivery(id: string, emailed: boolean, error?: string): Promise<void> {
  const { enquiries } = await collections();
  await enquiries.updateOne(
    { _id: parseId(id) },
    { $set: { delivery: { emailed, ...(error ? { error: error.slice(0, 300) } : {}), at: new Date() }, updatedAt: new Date() } }
  );
}

/* ─────────────────────────────────── Admin ───────────────────────────────── */

export async function listEnquiries(view: EnquiryView, limit = 200): Promise<EnquiryRecord[]> {
  const { enquiries } = await collections();
  const docs = await enquiries.find(VIEW_FILTERS[view]).sort({ createdAt: -1 }).limit(limit).toArray();
  return docs.map(toRecord);
}

export async function enquiryCounts(): Promise<Record<EnquiryView, number>> {
  const { enquiries } = await collections();
  const [newCount, all, flagged, archived] = await Promise.all(
    (["new", "all", "flagged", "archived"] as const).map((view) => enquiries.countDocuments(VIEW_FILTERS[view]))
  );
  return { new: newCount, all, flagged, archived };
}

export interface EnquiryInsights {
  /** Received in the last 30 days (archived included). */
  last30Days: number;
  /** Not archived, and the email attempt failed. */
  failedEmails: number;
  lastReceivedAt: string | null;
  /** The most recent email attempt for an enquiry. */
  lastDelivery: { emailed: boolean; at: string; error?: string } | null;
}

/** Numbers for the dashboard: volume, and whether enquiry emails are getting through. */
export async function enquiryInsights(): Promise<EnquiryInsights> {
  const { enquiries } = await collections();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [last30Days, failedEmails, latest, delivered] = await Promise.all([
    enquiries.countDocuments({ createdAt: { $gte: since } }),
    enquiries.countDocuments({ status: { $ne: "archived" }, "delivery.emailed": false, "delivery.at": { $exists: true } }),
    enquiries.find({}, { projection: { createdAt: 1 } }).sort({ createdAt: -1 }).limit(1).next(),
    enquiries.find({ "delivery.at": { $exists: true } }, { projection: { delivery: 1 } }).sort({ "delivery.at": -1 }).limit(1).next(),
  ]);
  return {
    last30Days,
    failedEmails,
    lastReceivedAt: latest?.createdAt.toISOString() ?? null,
    lastDelivery: delivered?.delivery.at
      ? { emailed: delivered.delivery.emailed, at: delivered.delivery.at.toISOString(), ...(delivered.delivery.error ? { error: delivered.delivery.error } : {}) }
      : null,
  };
}

/** Opens an enquiry; a new one becomes read. */
export async function openEnquiry(id: string): Promise<EnquiryRecord> {
  const { enquiries } = await collections();
  const _id = parseId(id);
  const doc = await enquiries.findOneAndUpdate(
    { _id, status: "new" },
    { $set: { status: "read", readAt: new Date(), updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  const found = doc ?? (await enquiries.findOne({ _id }));
  if (!found) throw new EnquiryError("Enquiry not found.");
  return toRecord(found);
}

export async function setEnquiryStatus(id: string, status: EnquiryStatus): Promise<EnquiryRecord> {
  const { enquiries } = await collections();
  const doc = await enquiries.findOneAndUpdate(
    { _id: parseId(id) },
    { $set: { status, updatedAt: new Date() }, ...(status === "new" ? { $unset: { readAt: "" } } : {}) },
    { returnDocument: "after" }
  );
  if (!doc) throw new EnquiryError("Enquiry not found.");
  return toRecord(doc);
}

export async function deleteEnquiry(id: string): Promise<EnquiryRecord> {
  const { enquiries } = await collections();
  const doc = await enquiries.findOneAndDelete({ _id: parseId(id) });
  if (!doc) throw new EnquiryError("That enquiry was already deleted.");
  return toRecord(doc);
}
