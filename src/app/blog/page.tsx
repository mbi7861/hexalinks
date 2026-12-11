import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import PageHero from "@/components/experience/PageHero";
import MagneticButton from "@/components/motion/MagneticButton";
import JournalIndex from "@/components/blog/JournalIndex";
import HomeCTA from "@/components/home/HomeCTA";
import { toSummary } from "@/data/journal";
import { createMetadata } from "@/lib/metadata";
import { SITE_URL } from "@/data/seo";
import { articleListSchema, schemaGraph, webPageSchema } from "@/lib/seo";
import { getPublishedPosts } from "@/lib/server/journal-repo";

export const revalidate = 300;

const DESCRIPTION = "Guides and insights on truck dispatching, fleet operations, rates and trucking back-office work from the Hexalinks team.";

const baseMetadata = createMetadata({ absoluteTitle: "Trucking & Dispatch Insights | Hexalinks Journal", description: DESCRIPTION, path: "/blog" });
// Advertise the RSS feed (src/app/blog/feed.xml/route.ts) to feed readers and crawlers.
export const metadata = { ...baseMetadata, alternates: { ...baseMetadata.alternates, types: { "application/rss+xml": "/blog/feed.xml" } } };

export default async function JournalPage() {
  const posts = (await getPublishedPosts()).map(toSummary);
  const topics = new Set(posts.map((post) => post.topic)).size;
  const latest = posts[0];

  return (
    <main data-surface="brand" className="relative overflow-x-clip text-ink">
      <JsonLd data={schemaGraph(...webPageSchema({ path: "/blog", name: "Journal", description: DESCRIPTION, type: "CollectionPage", crumbs: [{ name: "Journal", path: "/blog" }], mainEntityId: `${SITE_URL}/blog#articles` }), articleListSchema(posts))} />
      <PageHero
        id="journal-hero-heading"
        eyebrow="Journal"
        lines={[
          "Notes from",
          <>
            the <span className="nx-gradient-text">build.</span>
          </>,
        ]}
        lead="Dispatching, fleet operations and trucking back-office know-how — practical notes for owner-operators and fleet owners."
        facts={
          posts.length > 0
            ? [
                { term: "Articles", detail: String(posts.length).padStart(2, "0") },
                { term: "Topics", detail: String(topics).padStart(2, "0") },
                { term: "Latest", detail: new Date(`${latest.publishedAt}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }) },
                { term: "Format", detail: "Guides · Build notes" },
              ]
            : [
                { term: "Status", detail: "First articles soon" },
                { term: "Format", detail: "Guides · Build notes" },
              ]
        }
      >
        <MagneticButton>
          <Link href="#all-posts" className="nx-cta nx-cta--solid nx-cta--lg">
            <span>{posts.length > 0 ? "Browse articles" : "What's coming"}</span>
            <span className="nx-arrow" aria-hidden="true">
              ↓
            </span>
          </Link>
        </MagneticButton>
      </PageHero>

      <JournalIndex posts={posts} />
      <HomeCTA />
    </main>
  );
}
