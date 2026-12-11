import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { SITE_URL } from "@/data/seo";
import { submitToIndexNow } from "../../scripts/indexnow-core.mjs";

/** Give the server time to start answering before it fetches its own sitemap. */
const BOOT_DELAY_MS = 60_000;

async function currentBuildId(): Promise<string | null> {
  try {
    return (await readFile(path.join(process.cwd(), ".next", "BUILD_ID"), "utf8")).trim();
  } catch {
    return null;
  }
}

/**
 * Hosts like Passenger restart the Node process often, so a marker file keyed
 * by BUILD_ID keeps it to one submission per deploy.
 */
async function pingOncePerBuild() {
  const buildId = await currentBuildId();
  if (!buildId) return;

  const markerDir = path.join(os.tmpdir(), "hexalinks-seo");
  const marker = path.join(markerDir, `indexnow-${buildId}`);
  try {
    await readFile(marker);
    return; // Already submitted for this build.
  } catch {
    // Not submitted yet.
  }

  try {
    const { urls, status } = await submitToIndexNow({ site: SITE_URL });
    await mkdir(markerDir, { recursive: true });
    await writeFile(marker, new Date().toISOString());
    console.log(`[seo] IndexNow: submitted ${urls.length} URL(s) for build ${buildId} (HTTP ${status}).`);
  } catch (error) {
    // Never let SEO tooling affect the running site; the next boot retries.
    console.warn(`[seo] IndexNow submission skipped: ${error instanceof Error ? error.message : error}`);
  }
}

export function scheduleIndexNowPing() {
  if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(SITE_URL)) return;
  setTimeout(() => void pingOncePerBuild(), BOOT_DELAY_MS).unref();
}
