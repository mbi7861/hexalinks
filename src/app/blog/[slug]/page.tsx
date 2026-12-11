import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import ArticleView from "@/components/blog/ArticleView";
import HomeCTA from "@/components/home/HomeCTA";
import { isCompanyAuthor, postPath, readingMinutes, toSummary, type Post } from "@/data/journal";
import type { TeamMember } from "@/data/team";
import { createMetadata } from "@/lib/metadata";
import { ORGANIZATION_ID, absoluteUrl, clipDescription, fitTitle, isoDay, organizationRef, personId, schemaGraph, webPageSchema } from "@/lib/seo";
import { getPublishedPost, getPublishedPosts } from "@/lib/server/journal-repo";
import { getTeamSection } from "@/lib/server/sections-repo";

export const revalidate = 300;

interface Props {
  params: { slug: string };
}

const imageUrl = (src: string) => (src.startsWith("/") ? absoluteUrl(src) : src);

/** The cover, or the site's static share image (public/og.png) when it has none. */
const shareImage = (post: Post) =>
  post.cover?.src ? { url: imageUrl(post.cover.src), alt: post.cover.alt } : { url: absoluteUrl("/og.png"), alt: post.title };

/**
 * The organisation for company bylines ("Hexalinks"); otherwise a
 * Person, linked to the team section and their LinkedIn when they're on the team.
 */
function authorSchema(author: Post["author"], team: TeamMember[]) {
  if (isCompanyAuthor(author)) return organizationRef();
  const member = team.find((person) => person.name.trim().toLowerCase() === author.name.trim().toLowerCase());
  return {
    "@type": "Person",
    // A team member is the same Person as in the Organization's `member` list.
    ...(member ? { "@id": personId(member.name) } : {}),
    name: author.name,
    ...(author.role ? { jobTitle: author.role } : {}),
    ...(member ? { url: absoluteUrl("/about#team"), worksFor: { "@id": ORGANIZATION_ID }, ...(member.linkedin ? { sameAs: [member.linkedin] } : {}) } : {}),
  };
}

export async function generateStaticParams() {
  return (await getPublishedPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props) {
  const found = await getPublishedPost(params.slug);
  if (!found) return {};
  const { post } = found;
  return createMetadata({
    absoluteTitle: fitTitle(post.seoTitle || post.title),
    description: post.seoDescription || clipDescription(post.excerpt),
    path: postPath(post.slug),
    markdownPath: `${postPath(post.slug)}/md`,
    type: "article",
    publishedTime: isoDay(post.publishedAt),
    modifiedTime: isoDay(post.modifiedAt),
    authors: [post.author.name],
    image: shareImage(post),
  });
}

export default async function ArticlePage({ params }: Props) {
  const [found, team] = await Promise.all([getPublishedPost(params.slug), getTeamSection()]);
  if (!found) notFound();
  const { post, related } = found;
  const path = postPath(post.slug);

  return (
    <>
      <JsonLd
        data={schemaGraph(
          ...webPageSchema({ path, name: post.title, description: post.excerpt, crumbs: [{ name: "Journal", path: "/blog" }, { name: post.title, path }], image: shareImage(post).url, mainEntityId: `${absoluteUrl(path)}#article` }),
          {
            "@type": "BlogPosting",
            "@id": `${absoluteUrl(path)}#article`,
            headline: post.title,
            description: post.seoDescription || post.excerpt,
            datePublished: isoDay(post.publishedAt),
            dateModified: isoDay(post.modifiedAt),
            timeRequired: `PT${readingMinutes(post)}M`,
            author: authorSchema(post.author, team.members),
            publisher: organizationRef(true),
            inLanguage: "en",
            image: shareImage(post).url,
            ...(post.tags.length ? { keywords: post.tags.join(", ") } : {}),
            articleSection: post.topic,
            mainEntityOfPage: { "@id": `${absoluteUrl(path)}#webpage` },
          }
        )}
      />
      <ArticleView post={post} modifiedAt={post.modifiedAt} related={related.map(toSummary)}>
        <HomeCTA />
      </ArticleView>
    </>
  );
}
