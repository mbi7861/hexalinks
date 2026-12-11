import "server-only";
import { ObjectId, type WithId } from "mongodb";
import { collections, type ServiceDoc } from "@/lib/server/db/collections";
import { publicRead } from "@/lib/server/public-read";
import { linkServicePages, servicePagePath, type Offering, type ServicePage } from "@/data/offerings";
import type { ServiceInput } from "@/lib/validation/admin";
import { STATIC_OFFERINGS, STATIC_SERVICE_PAGES } from "@/data/static-services";

/** Cache tag for everything that shows services on the public site. */
export const SERVICES_TAG = "services";

export interface ServiceRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  glyph: Offering["glyph"];
  tags: string[];
  href: string;
  published: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

/** Errors whose message is safe to show an admin as-is. */
export class NotFoundError extends Error {}
export class DuplicateError extends Error {}
export class ConflictError extends Error {}

const toRecord = (doc: WithId<ServiceDoc>): ServiceRecord => ({
  id: doc._id.toHexString(),
  slug: doc.slug,
  title: doc.title,
  description: doc.description,
  glyph: doc.glyph,
  tags: doc.tags,
  href: doc.href ?? "",
  published: doc.published,
  order: doc.order,
  createdAt: doc.createdAt.toISOString(),
  updatedAt: doc.updatedAt.toISOString(),
  updatedBy: doc.updatedBy,
});

export function parseId(id: string): ObjectId {
  if (!/^[a-f0-9]{24}$/i.test(id)) throw new NotFoundError("Service not found.");
  return new ObjectId(id);
}

export function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "") // strip accents
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "service"
  );
}

/* ───────────────────────────────── Admin reads ────────────────────────────── */

export async function listServices(): Promise<ServiceRecord[]> {
  const { services } = await collections();
  const docs = await services.find().sort({ order: 1, createdAt: 1 }).toArray();
  return docs.map(toRecord);
}

export async function getService(id: string): Promise<ServiceRecord> {
  const { services } = await collections();
  const doc = await services.findOne({ _id: parseId(id) });
  if (!doc) throw new NotFoundError("Service not found.");
  return toRecord(doc);
}

export async function serviceCounts(): Promise<{ total: number; published: number; drafts: number }> {
  const { services } = await collections();
  const [total, published] = await Promise.all([
    services.countDocuments(),
    services.countDocuments({ published: true }),
  ]);
  return { total, published, drafts: total - published };
}

/** A service with its page (null until one is saved) — for the page editor. */
export async function getServicePageRecord(
  id: string
): Promise<{ service: ServiceRecord; page: ServicePage | null; editedAt: string | null }> {
  const { services } = await collections();
  const doc = await services.findOne({ _id: parseId(id) });
  if (!doc) throw new NotFoundError("Service not found.");
  if (!doc.page) return { service: toRecord(doc), page: null, editedAt: null };
  const { editedAt, ...page } = doc.page;
  return { service: toRecord(doc), page, editedAt: editedAt.toISOString() };
}

/* ──────────────────────────────── Admin writes ────────────────────────────── */

/** A slug unique within the collection (adds -2, -3… on collision). */
async function uniqueSlug(title: string, excludeId?: ObjectId): Promise<string> {
  const { services } = await collections();
  const base = slugify(title);
  for (let attempt = 1; attempt < 50; attempt += 1) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`;
    const clash = await services.findOne(
      excludeId ? { slug, _id: { $ne: excludeId } } : { slug },
      { projection: { _id: 1 } }
    );
    if (!clash) return slug;
  }
  throw new DuplicateError("Couldn't create a unique link name for this title.");
}

/** Save a service's page. The URL must be unique across services; returns the old slug so its cached page can be dropped. */
export async function saveServicePage(
  id: string,
  page: ServicePage,
  adminEmail: string
): Promise<{ service: ServiceRecord; editedAt: Date; previousSlug: string | null }> {
  const { services } = await collections();
  const _id = parseId(id);
  const clash = await services.findOne({ "page.slug": page.slug, _id: { $ne: _id } }, { projection: { title: 1 } });
  if (clash) throw new DuplicateError(`The ${clash.title} page already uses /services/${page.slug}. Pick another URL.`);

  const editedAt = new Date();
  const before = await services.findOneAndUpdate(
    { _id },
    { $set: { page: { ...page, editedAt }, updatedAt: editedAt, updatedBy: adminEmail } },
    { returnDocument: "before" }
  );
  if (!before) throw new NotFoundError("Service not found.");
  return { service: toRecord({ ...before, page: { ...page, editedAt } }), editedAt, previousSlug: before.page?.slug ?? null };
}

export async function createService(input: ServiceInput, adminEmail: string): Promise<ServiceRecord> {
  const { services } = await collections();
  const last = await services.find({}, { projection: { order: 1 } }).sort({ order: -1 }).limit(1).next();
  const now = new Date();
  const doc: ServiceDoc = {
    ...input,
    slug: await uniqueSlug(input.title),
    order: (last?.order ?? -1) + 1,
    createdAt: now,
    updatedAt: now,
    updatedBy: adminEmail,
  };
  const { insertedId } = await services.insertOne(doc);
  return toRecord({ ...doc, _id: insertedId });
}

export async function updateService(id: string, input: ServiceInput, adminEmail: string): Promise<ServiceRecord> {
  const { services } = await collections();
  const _id = parseId(id);
  const result = await services.findOneAndUpdate(
    { _id },
    {
      $set: {
        ...input,
        slug: await uniqueSlug(input.title, _id),
        updatedAt: new Date(),
        updatedBy: adminEmail,
      },
    },
    { returnDocument: "after" }
  );
  if (!result) throw new NotFoundError("Service not found.");
  return toRecord(result);
}

export async function setServicePublished(id: string, published: boolean, adminEmail: string): Promise<ServiceRecord> {
  const { services } = await collections();
  const result = await services.findOneAndUpdate(
    { _id: parseId(id) },
    { $set: { published, updatedAt: new Date(), updatedBy: adminEmail } },
    { returnDocument: "after" }
  );
  if (!result) throw new NotFoundError("Service not found.");
  return toRecord(result);
}

export async function deleteService(id: string): Promise<ServiceRecord> {
  const { services } = await collections();
  const result = await services.findOneAndDelete({ _id: parseId(id) });
  if (!result) throw new NotFoundError("Service not found.");
  return toRecord(result);
}

/** Persist a new order. `ids` must be exactly the current set of services. */
export async function reorderServices(ids: string[], adminEmail: string): Promise<void> {
  const { services } = await collections();
  const objectIds = ids.map(parseId);
  const existing = await services.countDocuments({ _id: { $in: objectIds } });
  const total = await services.countDocuments();
  if (existing !== ids.length || total !== ids.length || new Set(ids).size !== ids.length) {
    throw new ConflictError("The list changed while you were reordering. Refresh and try again.");
  }
  const now = new Date();
  await services.bulkWrite(
    objectIds.map((_id, order) => ({
      updateOne: { filter: { _id }, update: { $set: { order, updatedAt: now, updatedBy: adminEmail } } },
    }))
  );
}

/* ─────────────────────────────── Public site read ──────────────────────────── */

async function loadPublishedOfferings(): Promise<Offering[]> {
  const { services } = await collections();
  const docs = await services.find().sort({ order: 1, createdAt: 1 }).toArray();
  return docs
    .filter((doc) => doc.published)
    .map((doc, index) => ({
      index: String(index + 1).padStart(2, "0"),
      title: doc.title,
      description: doc.description,
      glyph: doc.glyph,
      tags: doc.tags,
      ...(doc.href ? { href: doc.href } : {}),
      ...(doc.page?.published ? { page: servicePagePath(doc.page.slug) } : {}),
    }));
}

/**
 * Services shown on the public site. Cached and tagged, so admin changes
 * revalidate it immediately; also refreshes every 5 minutes as a safety net.
 */
export const getPublishedOfferings = publicRead(loadPublishedOfferings, {
  label: "services",
  key: ["published-offerings"],
  tags: [SERVICES_TAG],
  revalidate: 300,
  // Static mode: with no database configured the site shows src/data/static-services.ts.
  fallback: STATIC_OFFERINGS,
});

/** A published service page with the service it belongs to. */
export interface PublishedServicePage extends ServicePage {
  title: string;
  description: string;
  tags: string[];
  /** "YYYY-MM-DD" — the day the page content last changed. */
  editedAt: string;
}

async function loadPublishedServicePages(): Promise<PublishedServicePage[]> {
  const { services } = await collections();
  const [docs, offerings] = await Promise.all([
    services.find({ published: true, "page.published": true }).sort({ order: 1, createdAt: 1 }).toArray(),
    loadPublishedOfferings(),
  ]);
  return docs.flatMap((doc) => {
    if (!doc.page) return [];
    const { editedAt, ...page } = doc.page;
    return [{ ...page, blocks: linkServicePages(page.blocks, offerings), title: doc.title, description: doc.description, tags: doc.tags, editedAt: editedAt.toISOString().slice(0, 10) }];
  });
}

/** Service pages that are live, in the services' display order. Same tag as the services, so any service save refreshes them. */
export const getPublishedServicePages = publicRead(loadPublishedServicePages, {
  label: "service pages",
  key: ["published-service-pages"],
  tags: [SERVICES_TAG],
  revalidate: 300,
  fallback: STATIC_SERVICE_PAGES,
});

export async function getPublishedServicePage(slug: string): Promise<PublishedServicePage | null> {
  return (await getPublishedServicePages()).find((page) => page.slug === slug) ?? null;
}
