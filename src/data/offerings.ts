import type { PostBlock } from "@/data/journal";
import { slugify } from "@/lib/utils";

/**
 * Service offerings ("What we do"). The services themselves live in MongoDB,
 * managed at /admin/services and read with getPublishedOfferings() in
 * src/lib/server/services-repo.ts. This file holds the shape, the glyphs and
 * the section heading defaults.
 */

/** Line drawings available for a service card (ServiceGlyph + Lottie). */
export const OFFERING_GLYPHS = [
  "truck",
  "route",
  "document",
  "invoice",
  "people",
  "shield",
  "calendar",
  "headset",
  "neural",
  "browser",
  "database",
  "device",
  "grid",
  "blocks",
] as const;

export type OfferingGlyph = (typeof OFFERING_GLYPHS)[number];

export const GLYPH_LABELS: Record<OfferingGlyph, string> = {
  truck: "Truck",
  route: "Route",
  document: "Paperwork",
  invoice: "Invoice",
  people: "Drivers",
  shield: "Compliance",
  calendar: "Schedule",
  headset: "Support",
  neural: "Network",
  browser: "Browser",
  database: "Database",
  device: "Mobile",
  grid: "Interface",
  blocks: "Blocks",
};

export interface Offering {
  /** Display index — "01", "02", ... */
  index: string;
  title: string;
  description: string;
  /** Selects the inline SVG drawn on the card. */
  glyph: OfferingGlyph;
  /** Short capability chips listed under the description. */
  tags: string[];
  /** Optional deep link, e.g. "/services#web-development". */
  href?: string;
  /** The service's own page, e.g. "/services/web-development" — only when it is published. */
  page?: string;
}

/** In-page anchor for a service's panel on /services, e.g. "web-development". */
export const offeringAnchor = (title: string) => slugify(title);

/**
 * Points inline `[label](/services#anchor)` links in content blocks at that
 * service's own page when one is published, so articles and service pages link
 * to the final URL without anyone editing them.
 */
export function linkServicePages<T>(blocks: T, offerings: Offering[]): T {
  const pages = new Map(offerings.flatMap((offering) => (offering.page ? [[offeringAnchor(offering.title), offering.page] as const] : [])));
  if (!pages.size) return blocks;
  const json = JSON.stringify(blocks).replace(/\]\(\/services#([\w-]+)\)/g, (link, anchor: string) => {
    const page = pages.get(anchor);
    return page ? `](${page})` : link;
  });
  return JSON.parse(json) as T;
}

/**
 * A service's own page at /services/<slug>, stored on the service document and
 * edited at /admin/services/[id]/service-page. Its body uses the Journal's
 * content blocks. Hidden until `published` (and the service itself) are on.
 */
export interface ServicePage {
  published: boolean;
  /** URL segment: /services/<slug>. Independent of the title, so renaming a service keeps its URL. */
  slug: string;
  /** The page's h1, e.g. "Truck Dispatching Services". */
  heading: string;
  /** Lead paragraph under the heading. */
  intro: string;
  blocks: PostBlock[];
  /** Case studies shown on the page, by slug, in this order. */
  projects: string[];
  /** Journal articles shown on the page, by slug, in this order. */
  posts: string[];
  /** Contact form service (src/data/inquiry.ts) the page's call to action pre-selects. */
  enquiry: string;
  seoTitle: string;
  seoDescription: string;
}

export const servicePagePath = (slug: string) => `/services/${slug}`;

/** Old template service URLs, redirected to /services in next.config.mjs — a page can't use them. */
export const RETIRED_SERVICE_SLUGS = ["brand-identity", "ux-ui-design", "custom-development"] as const;

export const emptyServicePage = (service: { title: string; slug: string; description: string }): ServicePage => ({
  published: false,
  slug: service.slug,
  heading: service.title,
  intro: service.description,
  blocks: [{ type: "paragraph", text: "" }],
  projects: [],
  posts: [],
  enquiry: "other",
  seoTitle: "",
  seoDescription: "",
});

/**
 * Heading above the service cards: "What we do" on the home page and
 * "Disciplines" on the Services page share the headline and intro. Edited at
 * /admin/sections/services; read with getServicesSection().
 */
export interface ServicesSectionContent {
  /** Show the "What we do" section on the home page. */
  published: boolean;
  /** Label on the home page. */
  eyebrow: string;
  /** Label on the Services page. */
  pageEyebrow: string;
  /** One entry per headline line (1–2); empty lines are skipped. */
  headline: string[];
  description: string;
}

export const servicesSectionDefaults: ServicesSectionContent = {
  published: true,
  eyebrow: "What we do",
  pageEyebrow: "Services",
  headline: ["One team for dispatch,", "fleet ops and back office."],
  description:
    "Choose dispatch only, back office only, or the full operation. We handle the calls, the paperwork and the follow-ups so your trucks keep moving and you keep growing.",
};
