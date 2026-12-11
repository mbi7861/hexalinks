import "server-only";
import { ObjectId, type WithId } from "mongodb";
import { collections, type PostDoc } from "@/lib/server/db/collections";
import { publicRead } from "@/lib/server/public-read";
import { readingMinutes, type Post } from "@/data/journal";
import { linkServicePages } from "@/data/offerings";
import { SERVICES_TAG, getPublishedOfferings } from "@/lib/server/services-repo";

/** Cache tag for everything that shows Journal articles. */
export const JOURNAL_TAG = "journal";

export interface PostRecord extends Post {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/** A live article, plus the day its content last changed (never before publishedAt) — for dateModified and the sitemap. */
export interface PublishedPost extends Post {
  modifiedAt: string;
}

/** A row in the admin list — the article without its body. */
export interface PostListItem extends Omit<PostRecord, "blocks"> {
  minutes: number;
  blockCount: number;
}

export class PostError extends Error {}

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** Copy only the Post fields — never leak Mongo internals. */
const toPost = (doc: PostDoc): Post => ({
  slug: doc.slug,
  title: doc.title,
  excerpt: doc.excerpt,
  topic: doc.topic,
  tags: doc.tags,
  author: doc.author,
  cover: doc.cover,
  blocks: doc.blocks,
  published: doc.published,
  publishedAt: toDay(doc.publishedAt),
  featured: doc.featured,
  seoTitle: doc.seoTitle ?? "",
  seoDescription: doc.seoDescription ?? "",
});

const toRecord = (doc: WithId<PostDoc>): PostRecord => ({
  ...toPost(doc),
  id: doc._id.toHexString(),
  createdAt: doc.createdAt.toISOString(),
  updatedAt: doc.updatedAt.toISOString(),
});

const fields = (post: Post) => ({ ...post, publishedAt: toDate(post.publishedAt) });

function parseId(id: string): ObjectId {
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) throw new PostError("Article not found.");
  return new ObjectId(id);
}

const SLUG_TAKEN = "Another article already uses this URL. Change the URL slug.";
const isDuplicate = (error: unknown) => (error as { code?: number }).code === 11000;

/* ───────────────────────────────── Admin ─────────────────────────────────── */

export async function listPosts(): Promise<PostListItem[]> {
  const { posts } = await collections();
  const docs = await posts.find().sort({ publishedAt: -1, createdAt: -1 }).toArray();
  return docs.map((doc) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { blocks, ...record } = toRecord(doc);
    return { ...record, minutes: readingMinutes(doc), blockCount: blocks.length };
  });
}

export async function getPostRecord(id: string): Promise<PostRecord> {
  const { posts } = await collections();
  const doc = await posts.findOne({ _id: parseId(id) });
  if (!doc) throw new PostError("Article not found.");
  return toRecord(doc);
}

export async function createPost(post: Post, adminEmail: string): Promise<PostRecord> {
  const { posts } = await collections();
  const now = new Date();
  const doc: PostDoc = { ...fields(post), createdAt: now, updatedAt: now, editedAt: now, updatedBy: adminEmail };
  try {
    const { insertedId } = await posts.insertOne(doc);
    return toRecord({ ...doc, _id: insertedId });
  } catch (error) {
    if (isDuplicate(error)) throw new PostError(SLUG_TAKEN);
    throw error;
  }
}

export async function updatePost(id: string, post: Post, adminEmail: string): Promise<PostRecord> {
  const { posts } = await collections();
  try {
    const doc = await posts.findOneAndUpdate(
      { _id: parseId(id) },
      { $set: { ...fields(post), updatedAt: new Date(), editedAt: new Date(), updatedBy: adminEmail } },
      { returnDocument: "after" }
    );
    if (!doc) throw new PostError("Article not found.");
    return toRecord(doc);
  } catch (error) {
    if (isDuplicate(error)) throw new PostError(SLUG_TAKEN);
    throw error;
  }
}

export async function setPostFlags(id: string, flags: Partial<Pick<Post, "published" | "featured">>, adminEmail: string): Promise<PostRecord> {
  const { posts } = await collections();
  const doc = await posts.findOneAndUpdate(
    { _id: parseId(id) },
    { $set: { ...flags, updatedAt: new Date(), updatedBy: adminEmail } },
    { returnDocument: "after" }
  );
  if (!doc) throw new PostError("Article not found.");
  return toRecord(doc);
}

export async function deletePost(id: string): Promise<PostRecord> {
  const { posts } = await collections();
  const doc = await posts.findOneAndDelete({ _id: parseId(id) });
  if (!doc) throw new PostError("That article was already deleted.");
  return toRecord(doc);
}

export async function knownTopics(): Promise<string[]> {
  const { posts } = await collections();
  return (await posts.distinct("topic")).filter(Boolean).sort((a, b) => a.localeCompare(b));
}

/* ─────────────────────────────── Public site ─────────────────────────────── */

async function loadPublishedPosts(): Promise<PublishedPost[]> {
  const { posts } = await collections();
  // Scheduled articles (future date) stay hidden until their day.
  const [docs, offerings] = await Promise.all([
    posts.find({ published: true, publishedAt: { $lte: new Date() } }).sort({ publishedAt: -1, createdAt: -1 }).toArray(),
    getPublishedOfferings(),
  ]);
  return docs.map((doc) => {
    const post = { ...toPost(doc), blocks: linkServicePages(doc.blocks, offerings) };
    const edited = doc.editedAt ? toDay(doc.editedAt) : post.publishedAt;
    return { ...post, modifiedAt: edited > post.publishedAt ? edited : post.publishedAt };
  });
}

/** Live articles, newest first. Cached and tagged; refreshes hourly so scheduled ones appear on their day. */
// The key names the cached shape: bump it when PublishedPost changes, so a persisted data cache never serves the old one.
export const getPublishedPosts = publicRead(loadPublishedPosts, {
  label: "journal",
  key: ["published-posts-v2"],
  // Services too: publishing a service page re-points article links to it.
  tags: [JOURNAL_TAG, SERVICES_TAG],
  revalidate: 3600,
  fallback: [],
});

export async function getPublishedPost(slug: string): Promise<{ post: PublishedPost; related: PublishedPost[] } | null> {
  const posts = await getPublishedPosts();
  const post = posts.find((item) => item.slug === slug);
  if (!post) return null;
  const others = posts.filter((item) => item.slug !== slug);
  const related = [...others.filter((item) => item.topic === post.topic), ...others.filter((item) => item.topic !== post.topic)].slice(0, 3);
  return { post, related };
}
