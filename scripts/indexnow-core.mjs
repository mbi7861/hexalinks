

const ENDPOINT = "https://api.indexnow.org/indexnow";

/**
 * @param {{ site: string, fetchImpl?: typeof fetch }} options
 * @returns {Promise<{ status: number, urls: string[] }>}
 */
export async function submitToIndexNow({ site, fetchImpl = fetch }) {
  const origin = site.replace(/\/+$/, "");
  const host = new URL(origin).host;

  const sitemapResponse = await fetchImpl(`${origin}/sitemap.xml`);
  if (!sitemapResponse.ok) throw new Error(`GET /sitemap.xml returned ${sitemapResponse.status}`);
  const sitemap = await sitemapResponse.text();
  const urls = [...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)]
    .map((match) => match[1])
    .filter((url) => new URL(url).host === host);
  if (urls.length === 0) throw new Error("sitemap.xml lists no URLs for this host");

  const keyLocation = `${origin}/indexnow-key.txt`;
  const keyResponse = await fetchImpl(keyLocation);
  if (!keyResponse.ok) throw new Error(`GET /indexnow-key.txt returned ${keyResponse.status}`);
  const key = (await keyResponse.text()).trim();
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error("indexnow-key.txt does not contain a valid key");

  const response = await fetchImpl(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation, urlList: urls }),
  });

  // 200 = accepted, 202 = accepted while the key is still being verified.
  if (response.status !== 200 && response.status !== 202) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`IndexNow returned ${response.status}${detail ? `: ${detail}` : ""}`);
  }

  return { status: response.status, urls };
}
