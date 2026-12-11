import { SITE_URL } from "@/data/seo";
import { COMPANY } from "@/data/site";
import { postPath } from "@/data/journal";
import { absoluteUrl, isoDay } from "@/lib/seo";
import { getPublishedPosts } from "@/lib/server/journal-repo";

export const dynamic = "force-static";
export const revalidate = 3600;

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rfc822 = (day: string) => new Date(isoDay(day)).toUTCString();

/** /blog/feed.xml — RSS 2.0 of the published Journal articles, newest first. */
export async function GET() {
  const posts = await getPublishedPosts();
  const items = posts
    .map((post) => {
      const url = absoluteUrl(postPath(post.slug));
      return `    <item>
      <title>${escape(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escape(post.excerpt)}</description>
      <pubDate>${rfc822(post.publishedAt)}</pubDate>
      <category>${escape(post.topic)}</category>
    </item>`;
    })
    .join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(`${COMPANY.name} Journal`)}</title>
    <link>${SITE_URL}/blog</link>
    <description>${escape("Truck dispatching, fleet operations and trucking back-office insights from the Hexalinks team.")}</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/blog/feed.xml" rel="self" type="application/rss+xml" />
${posts[0] ? `    <lastBuildDate>${rfc822(posts[0].modifiedAt)}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
