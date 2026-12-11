/**
 * SEO + GEO (generative engine optimisation) configuration.
 *
 * Everything search engines and AI answer engines see is generated from this
 * file plus the verified data in `site.ts`, `offerings.ts`, `work.ts`,
 * `industries.ts`, `process.ts` and `team.ts`:
 *
 *   /sitemap.xml   /robots.txt   /llms.txt   /manifest.webmanifest
 *   /og.png        /logo.png     favicons    per-page meta + JSON-LD
 *
 * `npm run build` audits the result automatically (scripts/seo-audit.mjs), and
 * the live server submits the sitemap to IndexNow once per deploy
 * (src/instrumentation.ts). Optional deploy-time values — search-console
 * verification tokens, a staging noindex switch — are env vars; see `.env.example`.
 */

import type { MetadataRoute } from "next";
import { COMPANY } from "@/data/site";

/** Canonical origin, no trailing slash. Override per environment if needed. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || COMPANY.url).replace(/\/+$/, "");

/**
 * Set SEO_BLOCK_INDEXING=true on staging / preview builds: every page becomes
 * noindex and robots.txt disallows everything, so a test copy never competes
 * with the real site.
 */
export const BLOCK_ALL_INDEXING = process.env.SEO_BLOCK_INDEXING === "true";

/**
 * Route prefixes to keep out of search + AI indexes: pages under them get
 * `noindex` and are left out of the sitemap and llms.txt. Empty — every public
 * page is indexable. Add a prefix here to hide a section that isn't ready.
 */
// Work and Journal are hidden until Hexalinks has content for them.
export const NOINDEX_PREFIXES: string[] = ["/projects", "/portfolio", "/blog"];

type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

export interface SeoRoute {
  path: string;
  /** Human label — used in breadcrumbs and llms.txt. */
  name: string;
  changeFrequency: ChangeFrequency;
  /** 0–1. Relative importance within this site only. */
  priority: number;
}

/** Top-level routes. Dynamic slugs are appended in `src/lib/seo.ts`. */
export const STATIC_ROUTES: SeoRoute[] = [
  { path: "/", name: "Home", changeFrequency: "weekly", priority: 1 },
  { path: "/contact", name: "Contact", changeFrequency: "monthly", priority: 0.8 },
  { path: "/services", name: "Services", changeFrequency: "monthly", priority: 0.9 },
  { path: "/about", name: "About", changeFrequency: "monthly", priority: 0.7 },
  { path: "/privacy", name: "Privacy Policy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/cookies", name: "Cookie Policy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms", name: "Terms & Conditions", changeFrequency: "yearly", priority: 0.2 },
];

/** Search phrases the site should be associated with. Keep them truthful. */
export const KEYWORDS: string[] = [
  "Hexalinks",
  "truck dispatch services",
  "truck dispatcher for owner operators",
  "fleet dispatch company",
  "trucking back office services",
  "fleet management services",
  "freight dispatching",
  "load booking and rate negotiation",
  "dry van dispatch",
  "reefer dispatch",
  "flatbed dispatch",
  "box truck dispatch",
  "hotshot dispatch",
  "power only dispatch",
  "trucking invoicing and billing",
  "carrier packet and broker setup",
  "driver coordination services",
  "outsourced trucking operations",
];

/**
 * Crawlers explicitly welcomed in robots.txt. `*` already allows them; naming
 * them documents intent and stops a future blanket rule from locking AI
 * answer engines (ChatGPT, Claude, Perplexity, Gemini, Copilot…) out by accident.
 */
export const NAMED_CRAWLERS: string[] = [
  "Googlebot",
  "Bingbot",
  "Google-Extended",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Applebot-Extended",
  "DuckAssistBot",
  "Amazonbot",
  "meta-externalagent",
  "MistralAI-User",
  "CCBot",
];

/** Paths no crawler should fetch. */
export const DISALLOWED_PATHS: string[] = ["/api/", "/admin"];

/**
 * Content-Signal line added to every robots.txt group
 * (https://contentsignals.org): how the content may be used once fetched.
 * A stated preference, not enforcement. `ai-train=yes` matches the current
 * policy — the training crawlers above (GPTBot, ClaudeBot, CCBot,
 * Google-Extended, Applebot-Extended) are allowed. Set it to "no" to opt out.
 */
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

/** Search-console ownership tokens. Set in the deploy environment, not here. */
export const SITE_VERIFICATION = {
  google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
  bing: process.env.BING_SITE_VERIFICATION || undefined,
  yandex: process.env.YANDEX_VERIFICATION || undefined,
};

/**
 * IndexNow key — lets the site tell Bing, Yandex, Seznam and Naver about new
 * URLs instantly (Bing's index also feeds ChatGPT search and Copilot).
 * The key is public by design: it is served at /indexnow-key.txt to prove the
 * submission comes from this host. Override with INDEXNOW_KEY if you rotate it.
 */
export const INDEXNOW_KEY = process.env.INDEXNOW_KEY || "479bdfb12e69127fdcd2c1275369f092";
