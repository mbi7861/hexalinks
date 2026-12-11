import "server-only";
import { BLOCK_ALL_INDEXING, INDEXNOW_KEY, SITE_URL } from "@/data/seo";
import { absoluteUrl } from "@/lib/seo";

const ENDPOINT = "https://api.indexnow.org/indexnow";

/**
 * Tells IndexNow (Bing, Yandex, Seznam, Naver, Yep — Bing also feeds ChatGPT
 * search and Copilot) that these pages changed, right after an admin save.
 * Deploys are covered separately by .github/workflows/indexnow.yml.
 *
 * Awaited with a short timeout rather than fired and forgotten: serverless
 * hosts freeze the function once the action returns. Failures are only
 * logged — SEO pings must never break a save. Off outside production, on
 * localhost, with SEO_BLOCK_INDEXING, or with INDEXNOW_AUTO=false.
 */
export async function notifyIndexNow(paths: string[]): Promise<void> {
  if (
    process.env.NODE_ENV !== "production" ||
    BLOCK_ALL_INDEXING ||
    process.env.INDEXNOW_AUTO === "false" ||
    /^https?:\/\/(localhost|127\.0\.0\.1)/.test(SITE_URL) ||
    paths.length === 0
  ) {
    return;
  }

  const urlList = Array.from(new Set(paths.map((path) => absoluteUrl(path))));
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(SITE_URL).host, key: INDEXNOW_KEY, keyLocation: absoluteUrl("/indexnow-key.txt"), urlList }),
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    // 200 = accepted, 202 = accepted while the key is still being verified.
    if (response.status !== 200 && response.status !== 202) console.warn(`[seo] IndexNow returned ${response.status} for ${urlList.join(", ")}`);
  } catch (error) {
    console.warn(`[seo] IndexNow ping skipped: ${error instanceof Error ? error.message : error}`);
  }
}
