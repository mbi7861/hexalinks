import { BLOCK_ALL_INDEXING, CONTENT_SIGNAL, DISALLOWED_PATHS, NAMED_CRAWLERS, SITE_URL } from "@/data/seo";

export const dynamic = "force-static";

/**
 * robots.txt as a route handler rather than `app/robots.ts`: Next's
 * MetadataRoute.Robots can't print a Content-Signal line.
 */
export function GET() {
  const body = BLOCK_ALL_INDEXING ? "User-Agent: *\nDisallow: /\n" : buildRobots();
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

function buildRobots(): string {
  // A crawler that matches a named group ignores `*`, so each group repeats
  // the disallow list and the content signal.
  const rules = ["Allow: /", ...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`), `Content-Signal: ${CONTENT_SIGNAL}`];
  const groups = [NAMED_CRAWLERS, ["*"]].map((agents) => [...agents.map((agent) => `User-Agent: ${agent}`), ...rules].join("\n"));
  return `${groups.join("\n\n")}\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;
}
