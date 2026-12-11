import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/lib/seo";
import { getPublishedProjects } from "@/lib/server/projects-repo";
import { getPublishedPosts } from "@/lib/server/journal-repo";
import { getPublishedServicePages } from "@/lib/server/services-repo";

export const revalidate = 300;

/** Indexable routes only — see NOINDEX_PREFIXES in src/data/seo.ts. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, posts, services] = await Promise.all([getPublishedProjects(), getPublishedPosts(), getPublishedServicePages()]);
  return sitemapEntries(projects, posts, services);
}
