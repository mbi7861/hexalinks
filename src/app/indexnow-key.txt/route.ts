import { INDEXNOW_KEY } from "@/data/seo";

/** IndexNow ownership proof, read by scripts/indexnow.mjs and the search engines. */
export const dynamic = "force-static";

export function GET() {
  return new Response(INDEXNOW_KEY, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
