import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import HomeCTA from "@/components/home/HomeCTA";
import ServicePageView from "@/components/services/ServicePageView";
import { toSummary } from "@/data/journal";
import { servicePagePath } from "@/data/offerings";
import { createMetadata } from "@/lib/metadata";
import { ORGANIZATION_ID, absoluteUrl, areaServed, clipDescription, fitTitle, schemaGraph, webPageSchema } from "@/lib/seo";
import { getPublishedPosts } from "@/lib/server/journal-repo";
import { getPublishedProjects } from "@/lib/server/projects-repo";
import { getPublishedServicePage, getPublishedServicePages } from "@/lib/server/services-repo";

export const revalidate = 300;

interface Props {
  params: { slug: string };
}

/** Picked slugs → the published items, in the order they were picked. */
function pick<T extends { slug: string }>(slugs: string[], items: T[]): T[] {
  return slugs.flatMap((slug) => items.find((item) => item.slug === slug) ?? []);
}

export async function generateStaticParams() {
  return (await getPublishedServicePages()).map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Props) {
  const page = await getPublishedServicePage(params.slug);
  if (!page) return {};
  return createMetadata({
    absoluteTitle: fitTitle(page.seoTitle || page.heading),
    description: page.seoDescription || clipDescription(page.intro),
    path: servicePagePath(page.slug),
  });
}

export default async function ServicePage({ params }: Props) {
  const page = await getPublishedServicePage(params.slug);
  if (!page) notFound();
  const [projects, posts] = await Promise.all([getPublishedProjects(), getPublishedPosts()]);
  const related = { projects: pick(page.projects, projects), posts: pick(page.posts, posts) };
  const path = servicePagePath(page.slug);
  const url = absoluteUrl(path);

  return (
    <>
      <JsonLd
        data={schemaGraph(...webPageSchema({ path, name: page.heading, description: page.intro, crumbs: [{ name: "Services", path: "/services" }, { name: page.title, path }], mainEntityId: `${url}#service` }), {
          "@type": "Service",
          "@id": `${url}#service`,
          url,
          name: page.title,
          serviceType: page.title,
          description: page.seoDescription || page.intro,
          provider: { "@id": ORGANIZATION_ID },
          areaServed: areaServed(),
          mainEntityOfPage: { "@id": `${url}#webpage` },
          ...(page.tags.length ? { keywords: page.tags.join(", ") } : {}),
        })}
      />
      <ServicePageView page={page} projects={related.projects} posts={related.posts.map(toSummary)}>
        <HomeCTA />
      </ServicePageView>
    </>
  );
}
