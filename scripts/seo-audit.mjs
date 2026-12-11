#!/usr/bin/env node
/**
 * SEO + GEO build audit.
 *
 * Runs automatically after every `npm run build` (the "postbuild" script), or
 * on its own with `npm run seo:audit`. It reads the prerendered output in
 * .next/server/app — no server needed — and checks what Google, Bing and AI
 * answer engines will actually receive:
 *
 *   robots.txt · sitemap.xml · llms.txt · web manifest · favicons · logo ·
 *   share image · IndexNow key · and, for every page: title, description,
 *   canonical, robots, Open Graph, Twitter card, <h1>, lang, image alt text
 *   and JSON-LD validity.
 *
 * Errors (things that stop a page ranking) fail the build. Warnings are printed
 * but do not.
 */

import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";

// Same .env files `next build` read, so SEO_BLOCK_INDEXING etc. agree with the build.
nextEnv.loadEnvConfig(process.cwd());

const APP_DIR = path.join(process.cwd(), ".next", "server", "app");
const BLOCKING_EXPECTED = process.env.SEO_BLOCK_INDEXING === "true";

const errors = [];
const warnings = [];
const error = (where, message) => errors.push(`${where} — ${message}`);
const warn = (where, message) => warnings.push(`${where} — ${message}`);

/* ──────────────────────────────── helpers ──────────────────────────────── */

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", "#x27": "'", nbsp: " " };
const decode = (value) => value.replace(/&(#x27|#39|amp|lt|gt|quot|apos|nbsp);/g, (_, name) => ENTITIES[name]);

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, "gi"))].map((match) => {
    const attrs = {};
    for (const [, key, value] of match[1].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) {
      attrs[key.toLowerCase()] = value === undefined ? "" : decode(value);
    }
    return attrs;
  });
}

const metaContent = (html, key, attr = "name") =>
  tags(html, "meta").filter((meta) => meta[attr] === key).map((meta) => meta.content ?? "");

const stripSlash = (url) => url.replace(/\/+$/, "");

async function readBuilt(relativePath) {
  const file = path.join(APP_DIR, relativePath);
  return existsSync(file) ? readFile(file) : null;
}

function pngSize(buffer) {
  const signature = "89504e470d0a1a0a";
  if (!buffer || buffer.subarray(0, 8).toString("hex") !== signature) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const PUBLIC_DIR = path.join(process.cwd(), "public");

/** Icons and share images are static files now (public/ and src/app/), not generated routes. */
async function readStatic(relativePath) {
  for (const base of [PUBLIC_DIR, path.join(process.cwd(), "src", "app")]) {
    const file = path.join(base, relativePath);
    if (existsSync(file)) return readFile(file);
  }
  return null;
}

/** "/og.png" → built body file for that static route, if any. */
function builtFileForPath(urlPath) {
  const clean = urlPath.split("?")[0].replace(/^\/+/, "");
  const candidates = clean === "" ? ["index.html"] : [`${clean}.body`, `${clean}.html`];
  return candidates.find((candidate) => existsSync(path.join(APP_DIR, candidate))) ?? null;
}

async function walkHtml(dir, base = "") {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const relative = path.join(base, entry.name);
    if (entry.isDirectory()) found.push(...(await walkHtml(path.join(dir, entry.name), relative)));
    else if (entry.name.endsWith(".html")) found.push(relative);
  }
  return found;
}

const htmlFileToPath = (file) => {
  const route = `/${file.replace(/\\/g, "/").replace(/\.html$/, "")}`;
  return route === "/index" ? "/" : route;
};

/* ─────────────────────────────── page audit ────────────────────────────── */

const seenTitles = new Map();
const seenDescriptions = new Map();

function auditPage(route, url, html) {
  const where = route;

  if (!/<html[^>]*\blang="[^"]+"/i.test(html)) error(where, "<html> is missing a lang attribute");

  const title = decode(html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? "");
  if (!title) error(where, "missing <title>");
  else {
    if (title.length > 60) warn(where, `title is ${title.length} chars — Google truncates around 60: "${title}"`);
    if (title.length < 15) warn(where, `title is very short: "${title}"`);
    if (seenTitles.has(title)) warn(where, `duplicate title (also on ${seenTitles.get(title)})`);
    seenTitles.set(title, route);
  }

  const description = metaContent(html, "description")[0] ?? "";
  if (!description) error(where, "missing meta description");
  else {
    if (description.length > 160) warn(where, `description is ${description.length} chars — keep it under ~160`);
    if (description.length < 70) warn(where, `description is ${description.length} chars — aim for 70–160`);
    if (seenDescriptions.has(description)) warn(where, `duplicate description (also on ${seenDescriptions.get(description)})`);
    seenDescriptions.set(description, route);
  }

  const canonicals = tags(html, "link").filter((link) => link.rel === "canonical");
  if (canonicals.length === 0) error(where, "missing canonical link");
  else if (canonicals.length > 1) error(where, `${canonicals.length} canonical links`);
  else if (stripSlash(canonicals[0].href) !== stripSlash(url)) {
    error(where, `canonical ${canonicals[0].href} does not match sitemap URL ${url}`);
  }

  const robots = [...metaContent(html, "robots"), ...metaContent(html, "googlebot")];
  if (robots.some((value) => /noindex/i.test(value))) error(where, "listed in sitemap.xml but marked noindex");

  for (const property of ["og:title", "og:description", "og:url", "og:image", "og:type"]) {
    if (metaContent(html, property, "property").length === 0) error(where, `missing ${property}`);
  }
  for (const image of metaContent(html, "og:image", "property")) {
    const { pathname, origin } = new URL(image, url);
    if (origin === new URL(url).origin && !builtFileForPath(pathname) && !existsSync(path.join(PUBLIC_DIR, pathname))) {
      error(where, `og:image ${image} is not a built file`);
    }
  }
  if (metaContent(html, "twitter:card").length === 0) warn(where, "missing twitter:card");

  const h1Count = (html.match(/<h1[\s>]/gi) ?? []).length;
  if (h1Count === 0) warn(where, "no <h1>");
  if (h1Count > 1) warn(where, `${h1Count} <h1> elements — use one per page`);

  const missingAlt = tags(html, "img").filter((img) => !("alt" in img)).length;
  if (missingAlt) warn(where, `${missingAlt} <img> without alt text`);

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (blocks.length === 0) warn(where, "no JSON-LD structured data");
  const types = [];
  for (const [, json] of blocks) {
    try {
      const data = JSON.parse(json);
      if (data["@context"] !== "https://schema.org") error(where, 'JSON-LD without "@context": "https://schema.org"');
      for (const node of data["@graph"] ?? [data]) types.push(...[].concat(node["@type"] ?? []));
    } catch (parseError) {
      error(where, `invalid JSON-LD: ${parseError.message}`);
    }
  }
  return { types };
}

/* ────────────────────────────────── main ───────────────────────────────── */

async function main() {
  if (!existsSync(APP_DIR)) {
    console.error("SEO audit: .next/server/app not found — run `next build` first.");
    process.exit(1);
  }

  // robots.txt
  const robots = (await readBuilt("robots.txt.body"))?.toString() ?? "";
  if (!robots) error("/robots.txt", "not generated");
  const blocksEverything = /^Disallow:\s*\/\s*$/im.test(robots);
  if (blocksEverything && !BLOCKING_EXPECTED) error("/robots.txt", "disallows the whole site (is SEO_BLOCK_INDEXING set?)");
  if (!blocksEverything && !/^Sitemap:\s*https:\/\//im.test(robots)) error("/robots.txt", "no absolute https Sitemap: line");

  // sitemap.xml
  const sitemap = (await readBuilt("sitemap.xml.body"))?.toString() ?? "";
  if (!sitemap) error("/sitemap.xml", "not generated");
  const urls = [...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => match[1]);
  if (urls.length === 0 && !BLOCKING_EXPECTED) error("/sitemap.xml", "lists no URLs");
  if (new Set(urls).size !== urls.length) error("/sitemap.xml", "contains duplicate URLs");
  const origins = new Set(urls.map((url) => new URL(url).origin));
  if (origins.size > 1) error("/sitemap.xml", `mixes origins: ${[...origins].join(", ")}`);
  for (const url of urls) if (!url.startsWith("https://")) error("/sitemap.xml", `non-https URL ${url}`);

  // Every sitemap page
  const sitemapPaths = new Set();
  let homeTypes = [];
  for (const url of urls) {
    const route = new URL(url).pathname.replace(/\/+$/, "") || "/";
    sitemapPaths.add(route);
    const file = route === "/" ? "index.html" : `${route.slice(1)}.html`;
    const html = (await readBuilt(file))?.toString();
    if (!html) {
      warn(route, "in sitemap but not prerendered — could not audit");
      continue;
    }
    const { types } = auditPage(route, url, html);
    if (route === "/") homeTypes = types;
  }
  if (urls.length && !homeTypes.includes("Organization")) error("/", "no Organization JSON-LD on the home page");

  // Pages outside the sitemap must be deliberately noindexed.
  for (const file of await walkHtml(APP_DIR)) {
    const route = htmlFileToPath(file);
    if (sitemapPaths.has(route) || /(^|\/)_not-found$|^\/(404|500)$/.test(route)) continue;
    const html = (await readFile(path.join(APP_DIR, file))).toString();
    const robotsValues = [...metaContent(html, "robots"), ...metaContent(html, "googlebot")];
    if (!robotsValues.some((value) => /noindex/i.test(value))) {
      warn(route, "indexable page missing from sitemap.xml (add it, or noindex it in src/data/seo.ts)");
    }
  }

  // llms.txt
  const llms = (await readBuilt("llms.txt.body"))?.toString() ?? "";
  if (!llms) error("/llms.txt", "not generated");
  else {
    if (!llms.startsWith("# ")) error("/llms.txt", "must start with an H1 (# Name)");
    if (!/^> /m.test(llms)) warn("/llms.txt", "no > summary line");
    for (const url of urls) if (!llms.includes(url)) warn("/llms.txt", `does not link ${url}`);
  }

  // Manifest + icons
  const manifestRaw = (await readBuilt("manifest.webmanifest.body"))?.toString();
  if (!manifestRaw) error("/manifest.webmanifest", "not generated");
  else {
    try {
      const manifest = JSON.parse(manifestRaw);
      for (const field of ["name", "short_name", "start_url", "icons"]) {
        if (!manifest[field]) error("/manifest.webmanifest", `missing ${field}`);
      }
      for (const icon of manifest.icons ?? []) {
        const size = pngSize(await readStatic(icon.src.replace(/^\/+/, "")));
        if (!size) error("/manifest.webmanifest", `icon ${icon.src} is not a built PNG`);
        else if (icon.sizes && icon.sizes !== `${size.width}x${size.height}`) {
          error("/manifest.webmanifest", `icon ${icon.src} declares ${icon.sizes} but is ${size.width}x${size.height}`);
        }
      }
    } catch (parseError) {
      error("/manifest.webmanifest", `invalid JSON: ${parseError.message}`);
    }
  }

  if (!(await readStatic("icon.svg"))) error("/icon.svg", "missing favicon (src/app/icon.svg)");
  const images = [
    { route: "/apple-icon.png", file: "apple-icon.png", check: (s) => s.width === 180, rule: "180×180" },
    { route: "/logo.png", file: "logo.png", check: (s) => s.width >= 112 && s.width === s.height, rule: "square, ≥112px" },
    { route: "/og.png", file: "og.png", check: (s) => s.width === 1200 && s.height === 630, rule: "1200×630" },
  ];
  for (const { route, file, check, rule } of images) {
    const size = pngSize(await readStatic(file));
    if (!size) error(route, "not generated as a PNG");
    else if (!check(size)) error(route, `is ${size.width}×${size.height}, expected ${rule}`);
  }

  const indexNowKey = (await readBuilt("indexnow-key.txt.body"))?.toString().trim() ?? "";
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(indexNowKey)) warn("/indexnow-key.txt", "missing or invalid IndexNow key");

  const homeHtml = (await readBuilt("index.html"))?.toString() ?? "";
  if (homeHtml && metaContent(homeHtml, "google-site-verification").length === 0 && !BLOCKING_EXPECTED) {
    warnings.push(
      "Search Console — no google-site-verification tag (optional: set GOOGLE_SITE_VERIFICATION, or verify by DNS instead)"
    );
  }

  /* report */
  const bold = (text) => `\x1b[1m${text}\x1b[0m`;
  const red = (text) => `\x1b[31m${text}\x1b[0m`;
  const yellow = (text) => `\x1b[33m${text}\x1b[0m`;
  const green = (text) => `\x1b[32m${text}\x1b[0m`;

  console.log(`\n${bold("SEO / GEO audit")} — ${urls.length} indexable page(s)${BLOCKING_EXPECTED ? " (SEO_BLOCK_INDEXING=true)" : ""}`);
  for (const message of errors) console.log(`  ${red("✖")} ${message}`);
  for (const message of warnings) console.log(`  ${yellow("!")} ${message}`);
  if (errors.length === 0) {
    console.log(`  ${green("✔")} ${warnings.length ? `passed with ${warnings.length} warning(s)` : "all checks passed"}\n`);
  } else {
    console.log(`\n  ${red(`${errors.length} error(s)`)} — fix these before deploying.\n`);
    process.exit(1);
  }
}

main();
