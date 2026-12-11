import { postPath } from "@/data/journal";
import { markdownResponse, postToMarkdown } from "@/lib/markdown";
import { getPublishedPost, getPublishedPosts } from "@/lib/server/journal-repo";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getPublishedPosts()).map((post) => ({ slug: post.slug }));
}

/** The article as Markdown, for AI agents (linked from the page as rel="alternate"). */
export async function GET(_request: Request, { params }: { params: { slug: string } }) {
  const found = await getPublishedPost(params.slug);
  if (!found) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return markdownResponse(postToMarkdown(found.post), postPath(found.post.slug));
}
