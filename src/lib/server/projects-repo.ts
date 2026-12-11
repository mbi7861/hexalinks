import "server-only";
import { ObjectId, type WithId } from "mongodb";
import { collections, type ProjectDoc } from "@/lib/server/db/collections";
import { publicRead } from "@/lib/server/public-read";
import type { Project } from "@/data/portfolio";

/** Cache tag for everything that shows projects on the public site. */
export const PROJECTS_TAG = "projects";

export interface ProjectRecord extends Project {
  id: string;
  order: number;
  updatedAt: string;
  updatedBy: string;
}

/** Errors whose message is safe to show an admin as-is. */
export class ProjectError extends Error {}

/** Copy only the Project fields — never leak Mongo internals to callers. */
const toProject = (doc: Omit<Project, "editedAt">): Project => ({
  slug: doc.slug,
  title: doc.title,
  tagline: doc.tagline,
  summary: doc.summary,
  category: doc.category,
  attribution: doc.attribution,
  year: doc.year,
  published: doc.published,
  featured: doc.featured,
  cover: doc.cover,
  headline: doc.headline,
  heroImage: doc.heroImage,
  video: doc.video,
  challenge: doc.challenge,
  solution: doc.solution,
  deliverables: doc.deliverables,
  process: doc.process,
  featuresTitle: doc.featuresTitle,
  features: doc.features,
  screens: doc.screens,
  showcase: doc.showcase,
  testimonial: doc.testimonial,
});

const toRecord = (doc: WithId<ProjectDoc>): ProjectRecord => ({
  ...toProject(doc),
  id: doc._id.toHexString(),
  order: doc.order,
  updatedAt: doc.updatedAt.toISOString(),
  updatedBy: doc.updatedBy,
});

function parseId(id: string): ObjectId {
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) throw new ProjectError("Project not found.");
  return new ObjectId(id);
}

const isDuplicate = (error: unknown) => (error as { code?: number }).code === 11000;
const SLUG_TAKEN = "Another project already uses this URL. Change the URL slug.";

/* ───────────────────────────────── Admin ─────────────────────────────────── */

export async function listProjects(): Promise<ProjectRecord[]> {
  const { projects } = await collections();
  const docs = await projects.find().sort({ order: 1, createdAt: 1 }).toArray();
  return docs.map(toRecord);
}

export async function getProjectRecord(id: string): Promise<ProjectRecord> {
  const { projects } = await collections();
  const doc = await projects.findOne({ _id: parseId(id) });
  if (!doc) throw new ProjectError("Project not found.");
  return toRecord(doc);
}

export async function createProject(input: Project, adminEmail: string): Promise<ProjectRecord> {
  const { projects } = await collections();
  const last = await projects.find({}, { projection: { order: 1 } }).sort({ order: -1 }).limit(1).next();
  const now = new Date();
  const doc: ProjectDoc = { ...toProject(input), order: (last?.order ?? -1) + 1, createdAt: now, updatedAt: now, editedAt: now, updatedBy: adminEmail };
  try {
    const { insertedId } = await projects.insertOne(doc);
    return toRecord({ ...doc, _id: insertedId });
  } catch (error) {
    if (isDuplicate(error)) throw new ProjectError(SLUG_TAKEN);
    throw error;
  }
}

export async function updateProject(id: string, input: Project, adminEmail: string): Promise<ProjectRecord> {
  const { projects } = await collections();
  try {
    const doc = await projects.findOneAndUpdate(
      { _id: parseId(id) },
      { $set: { ...toProject(input), updatedAt: new Date(), editedAt: new Date(), updatedBy: adminEmail } },
      { returnDocument: "after" }
    );
    if (!doc) throw new ProjectError("Project not found.");
    return toRecord(doc);
  } catch (error) {
    if (isDuplicate(error)) throw new ProjectError(SLUG_TAKEN);
    throw error;
  }
}

export async function setProjectFlags(
  id: string,
  flags: Partial<Pick<Project, "published" | "featured">>,
  adminEmail: string
): Promise<ProjectRecord> {
  const { projects } = await collections();
  const doc = await projects.findOneAndUpdate(
    { _id: parseId(id) },
    { $set: { ...flags, updatedAt: new Date(), updatedBy: adminEmail } },
    { returnDocument: "after" }
  );
  if (!doc) throw new ProjectError("Project not found.");
  return toRecord(doc);
}

export async function deleteProject(id: string): Promise<ProjectRecord> {
  const { projects } = await collections();
  const doc = await projects.findOneAndDelete({ _id: parseId(id) });
  if (!doc) throw new ProjectError("That project was already deleted.");
  return toRecord(doc);
}

export async function reorderProjects(ids: string[], adminEmail: string): Promise<void> {
  const { projects } = await collections();
  const objectIds = ids.map(parseId);
  if ((await projects.countDocuments({ _id: { $in: objectIds } })) !== ids.length) {
    throw new ProjectError("The list changed while you were reordering. Reload and try again.");
  }
  const now = new Date();
  await projects.bulkWrite(
    objectIds.map((_id, order) => ({ updateOne: { filter: { _id }, update: { $set: { order, updatedAt: now, updatedBy: adminEmail } } } }))
  );
}

/* ─────────────────────────────── Public site ─────────────────────────────── */

async function loadPublishedProjects(): Promise<Project[]> {
  const { projects } = await collections();
  const docs = await projects.find().sort({ order: 1, createdAt: 1 }).toArray();
  // Projects saved before editedAt existed fall back to updatedAt, the closest real date.
  return docs
    .filter((doc) => doc.published)
    .map((doc) => ({ ...toProject(doc), editedAt: (doc.editedAt ?? doc.updatedAt).toISOString().slice(0, 10) }));
}

/** Published projects in display order. Cached and tagged; admin saves refresh it immediately. */
export const getPublishedProjects = publicRead(loadPublishedProjects, {
  label: "projects",
  // Bump the key when the cached shape changes, so a persisted data cache never serves the old one.
  key: ["published-projects-v2"],
  tags: [PROJECTS_TAG],
  revalidate: 300,
  fallback: [],
});

export async function getPublishedProject(slug: string): Promise<{ project: Project; next: Project | null } | null> {
  const projects = await getPublishedProjects();
  const index = projects.findIndex((project) => project.slug === slug);
  if (index === -1) return null;
  return { project: projects[index], next: projects.length > 1 ? projects[(index + 1) % projects.length] : null };
}
