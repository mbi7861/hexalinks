#!/usr/bin/env node
/**
 * IndexNow submission — tells Bing, Yandex, Seznam, Naver and Yep that the
 * site's URLs are new or changed, so they are recrawled within hours instead of
 * weeks. Bing's index also feeds ChatGPT search and Microsoft Copilot.
 *
 * You normally never run this: src/instrumentation.ts calls it once per deploy
 * when the production server starts. To submit by hand:
 *
 *   npm run seo:ping                       # uses NEXT_PUBLIC_SITE_URL or the built robots.txt
 *   npm run seo:ping -- --site https://hexalinks.co
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { submitToIndexNow } from "./indexnow-core.mjs";

async function resolveSiteFromBuild() {
  try {
    const robots = await readFile(path.join(process.cwd(), ".next", "server", "app", "robots.txt.body"), "utf8");
    const sitemapLine = robots.match(/^Sitemap:\s*(\S+)/im);
    return sitemapLine ? new URL(sitemapLine[1]).origin : null;
  } catch {
    return null;
  }
}

async function main() {
  const flagIndex = process.argv.indexOf("--site");
  const site =
    (flagIndex > -1 ? process.argv[flagIndex + 1] : null) ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (await resolveSiteFromBuild());

  if (!site) {
    console.error("IndexNow: no site URL. Pass --site https://example.com or run `npm run build` first.");
    process.exit(1);
  }

  try {
    const { status, urls } = await submitToIndexNow({ site });
    console.log(`IndexNow: submitted ${urls.length} URL(s) for ${new URL(site).host} (HTTP ${status}).`);
    for (const url of urls) console.log(`  ${url}`);
  } catch (error) {
    console.error(`IndexNow: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}

main();
