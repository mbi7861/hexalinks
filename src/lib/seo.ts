import type { Metadata, MetadataRoute } from "next";
import {
  BLOCK_ALL_INDEXING,
  NOINDEX_PREFIXES,
  SITE_URL,
  STATIC_ROUTES,
  type SeoRoute,
} from "@/data/seo";
import { COMPANY, CONTACT_INFO, SOCIAL_LINKS, hasEmail, hasPhone } from "@/data/site";
import { offeringAnchor, servicePagePath, type Offering } from "@/data/offerings";
import { stackSectionDefaults } from "@/data/capabilities";
import type { Industry } from "@/data/industries";
import { teamSectionDefaults, type TeamMember } from "@/data/team";
import { ATTRIBUTION_LABELS, PROJECT_CATEGORY_LABELS, projectPath, type Project } from "@/data/portfolio";
import { postPath } from "@/data/journal";
import { LEGAL_UPDATED, legalDocuments } from "@/data/legal";
import { slugify } from "@/lib/utils";

/** The fields of a Journal article the sitemap and llms.txt need. */
type ArticleRoute = { slug: string; title: string; publishedAt: string; modifiedAt?: string };
/** The fields of a published service page the sitemap and llms.txt need. */
type ServiceRoute = { slug: string; heading: string; editedAt: string };

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** "December 12, 2026" (US) or "12 December 2026" → that day at 00:00 UTC. */
function parseLongDate(text: string): Date | undefined {
  const us = text.trim().match(/^([A-Za-z]+) (\d{1,2}),? (\d{4})$/);
  const uk = text.trim().match(/^(\d{1,2}) ([A-Za-z]+) (\d{4})$/);
  const [monthName, day, year] = us ? [us[1], us[2], us[3]] : uk ? [uk[2], uk[1], uk[3]] : [];
  const month = monthName ? MONTHS.indexOf(monthName.toLowerCase()) : -1;
  return month >= 0 ? new Date(Date.UTC(Number(year), month, Number(day))) : undefined;
}

const utcDay = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * A content day ("2026-09-13") as a full ISO timestamp for schema and article
 * meta. Noon in New York, so the day reads the same in every timezone from
 * Hawaii to New Zealand (a date-only value lets Google guess one).
 */
export const isoDay = (day: string) => `${day}T12:00:00-05:00`;

/* ───────────────────────────── URLs + indexing ───────────────────────────── */

/**
 * "/contact" → "https://hexalinks.co/contact", "/" → the bare origin —
 * the same form Next.js prints for the canonical and og:url tags.
 */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//.test(path)) return path;
  const normalised = path.startsWith("/") ? path : `/${path}`;
  return normalised === "/" ? SITE_URL : `${SITE_URL}${normalised}`;
}

export function isIndexable(path: string): boolean {
  if (BLOCK_ALL_INDEXING) return false;
  return !NOINDEX_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function robotsFor(path: string): Metadata["robots"] {
  if (!isIndexable(path)) {
    return { index: false, follow: true, googleBot: { index: false, follow: true } };
  }
  return {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  };
}

interface IndexRoute extends SeoRoute {
  lastModified?: Date;
}

/** Every route the site renders, before the indexability filter. */
function allRoutes(portfolio: Project[], articles: ArticleRoute[], services: ServiceRoute[]): IndexRoute[] {
  const articleDay = (article: ArticleRoute) => article.modifiedAt ?? article.publishedAt;
  const newestArticle = articles.map(articleDay).sort().pop();
  const newestProject = portfolio.flatMap((project) => project.editedAt ?? []).sort().pop();
  const legalUpdated = parseLongDate(LEGAL_UPDATED);
  const legalPaths = new Set<string>(legalDocuments.map((doc) => doc.path));

  return [
    // Only pages with a real content date get one: the Journal (its newest article) and the legal pages.
    ...STATIC_ROUTES.map((route) => ({
      ...route,
      ...(route.path === "/blog" && newestArticle ? { lastModified: utcDay(newestArticle) } : {}),
      ...(route.path === "/projects" && newestProject ? { lastModified: utcDay(newestProject) } : {}),
      ...(legalPaths.has(route.path) && legalUpdated ? { lastModified: legalUpdated } : {}),
    })),
    ...services.map((service) => ({
      path: servicePagePath(service.slug),
      name: service.heading,
      changeFrequency: "monthly" as const,
      priority: 0.8,
      lastModified: utcDay(service.editedAt),
    })),
    ...portfolio.map((project) => ({
      path: projectPath(project.slug),
      name: project.title,
      changeFrequency: "monthly" as const,
      priority: 0.7,
      ...(project.editedAt ? { lastModified: utcDay(project.editedAt) } : {}),
    })),
    ...articles.map((article) => ({
      path: postPath(article.slug),
      name: article.title,
      changeFrequency: "yearly" as const,
      priority: 0.5,
      lastModified: utcDay(articleDay(article)),
    })),
  ];
}

/** Routes that belong in the sitemap and llms.txt. */
export function indexableRoutes(portfolio: Project[] = [], articles: ArticleRoute[] = [], services: ServiceRoute[] = []): IndexRoute[] {
  return allRoutes(portfolio, articles, services).filter((route) => isIndexable(route.path));
}

export function sitemapEntries(portfolio?: Project[], articles?: ArticleRoute[], services?: ServiceRoute[]): MetadataRoute.Sitemap {
  return indexableRoutes(portfolio, articles, services).map((route) => ({
    url: absoluteUrl(route.path),
    // Only real content dates — a lastmod that changes on every build teaches Google to ignore it.
    ...(route.lastModified ? { lastModified: route.lastModified } : {}),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}

/**
 * Fits text to a search-result description. Prefers ending on a complete
 * sentence, then at a clause break (", " "; " ": ") closed with a full stop, and
 * only falls back to a mid-sentence "…" when neither leaves at least `min`
 * characters — a description cut off mid-thought reads as broken.
 */
export function clipDescription(text: string, max = 160, min = 110): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const window = clean.slice(0, max);

  const sentenceEnd = Math.max(...[". ", "! ", "? "].map((mark) => window.lastIndexOf(mark)));
  if (sentenceEnd + 1 >= min) return window.slice(0, sentenceEnd + 1);

  const clauseBreak = Math.max(...[", ", "; ", ": ", " — ", " – "].map((mark) => window.slice(0, max - 1).lastIndexOf(mark)));
  if (clauseBreak >= min - 1) return `${window.slice(0, clauseBreak).replace(/[\s,.;:—–-]+$/, "")}.`;

  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 30)).replace(/[\s,.;:—–-]+$/, "")}…`;
}

/** A page title that fits the ~60 characters search results show, adding the brand when there's room. */
export function fitTitle(title: string, brand = "Hexalinks"): string {
  const branded = `${title} | ${brand}`;
  if (branded.length <= 60) return branded;
  if (title.length <= 60) return title;
  // "Name — long tagline": keep the name and as much of the tagline as fits.
  return clipDescription(title, 60);
}

/* ─────────────────────────────── Share assets ────────────────────────────── */

export const SHARE_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: `${COMPANY.name} — ${COMPANY.summary}`,
} as const;

export const LOGO_IMAGE = { url: "/logo.png", width: 512, height: 512 } as const;

/* ───────────────────────────────── JSON-LD ───────────────────────────────── */

type Thing = Record<string, unknown>;

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const LOGO_ID = `${SITE_URL}/#logo`;

/** A team member's Person node, shared by the Organization `member` list and article bylines. */
export const personId = (name: string) => `${SITE_URL}/about#${slugify(name)}`;

/** A service's Service node: its own page's `#service` when published, otherwise its panel on /services. */
export const serviceId = (offering: Offering) =>
  offering.page ? `${absoluteUrl(offering.page)}#service` : `${SITE_URL}/services#${offeringAnchor(offering.title)}`;

/** Where clients are, as schema.org places (COMPANY.areaServed). */
export const areaServed = () => COMPANY.areaServed.map((place) => ({ "@type": place.type, name: place.name }));

/** The organisation with enough inline to stand alone for parsers that don't merge script blocks. */
export const organizationRef = (withLogo = false): Thing => ({
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: COMPANY.name,
  url: absoluteUrl("/"),
  ...(withLogo ? { logo: absoluteUrl(LOGO_IMAGE.url) } : {}),
});

export function schemaGraph(...nodes: Thing[]): Thing {
  return { "@context": "https://schema.org", "@graph": nodes };
}

/**
 * The organisation, as search engines and AI answer engines should understand
 * it. Only verified fields from `src/data/*` — contact details appear once they
 * are filled in, and nothing (ratings, headcount, clients) is invented.
 */
export function organizationSchema(
  offerings: Offering[] = [],
  teamMembers: TeamMember[] = teamSectionDefaults.members,
  capabilities: string[] = stackSectionDefaults.capabilities
): Thing {
  const knowsAbout = Array.from(
    new Set([...offerings.map((o) => o.title), ...capabilities, ...offerings.flatMap((o) => o.tags)])
  );

  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: COMPANY.name,
    alternateName: COMPANY.shortName,
    url: absoluteUrl("/"),
    logo: {
      "@type": "ImageObject",
      "@id": LOGO_ID,
      url: absoluteUrl(LOGO_IMAGE.url),
      width: LOGO_IMAGE.width,
      height: LOGO_IMAGE.height,
      caption: COMPANY.name,
    },
    image: { "@id": LOGO_ID },
    description: COMPANY.about,
    slogan: COMPANY.positioning,
    ...(COMPANY.founded ? { foundingDate: COMPANY.founded } : {}),
    ...(COMPANY.founder ? { founder: { "@type": "Person", "@id": personId(COMPANY.founder), name: COMPANY.founder } } : {}),
    areaServed: areaServed(),
    address: {
      "@type": "PostalAddress",
      ...(CONTACT_INFO.streetAddress ? { streetAddress: CONTACT_INFO.streetAddress } : {}),
      ...(CONTACT_INFO.postalCode ? { postalCode: CONTACT_INFO.postalCode } : {}),
      ...(COMPANY.city ? { addressLocality: COMPANY.city } : {}),
      ...(COMPANY.region ? { addressRegion: COMPANY.region } : {}),
      addressCountry: COMPANY.countryCode,
    },
    ...(hasEmail ? { email: CONTACT_INFO.email } : {}),
    ...(hasPhone ? { telephone: CONTACT_INFO.phone } : {}),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      url: absoluteUrl("/contact"),
      availableLanguage: ["English"],
      ...(hasEmail ? { email: CONTACT_INFO.email } : {}),
      ...(hasPhone ? { telephone: CONTACT_INFO.phone } : {}),
    },
    knowsAbout,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${COMPANY.name} services`,
      itemListElement: offerings.map((offering) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          "@id": serviceId(offering),
          name: offering.title,
          description: offering.description,
          serviceType: offering.title,
          provider: { "@id": ORGANIZATION_ID },
          ...(offering.page || offering.href ? { url: absoluteUrl(offering.page ?? offering.href!) } : {}),
        },
      })),
    },
    member: teamMembers.map((person) => ({
      "@type": "Person",
      "@id": personId(person.name),
      name: person.name,
      url: absoluteUrl("/about#team"),
      worksFor: { "@id": ORGANIZATION_ID },
      ...(person.role ? { jobTitle: person.role } : {}),
      ...(person.skills.length ? { knowsAbout: person.skills } : {}),
      ...(person.linkedin ? { sameAs: [person.linkedin] } : {}),
      ...(person.photo ? { image: absoluteUrl(person.photo) } : {}),
    })),
    sameAs: SOCIAL_LINKS.map((link) => link.href),
  };
}

export function websiteSchema(): Thing {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: absoluteUrl("/"),
    name: COMPANY.name,
    alternateName: COMPANY.shortName,
    description: COMPANY.summary,
    inLanguage: "en",
    publisher: { "@id": ORGANIZATION_ID },
  };
}

interface Crumb {
  name: string;
  path: string;
}

export function webPageSchema({
  path,
  name,
  description,
  type = "WebPage",
  crumbs,
  image,
  mainEntityId,
}: {
  path: string;
  name: string;
  description: string;
  /** schema.org WebPage subtype, e.g. "ContactPage", "AboutPage". */
  type?: string;
  /** Breadcrumb trail after "Home". Omit on the home page. */
  crumbs?: Crumb[];
  /** The page's main image (absolute or site path); defaults to the share image. */
  image?: string;
  /** `@id` of the thing the page is about (its Service, case study, article list…). */
  mainEntityId?: string;
}): Thing[] {
  const legalUpdated = legalDocuments.some((doc) => doc.path === path) ? parseLongDate(LEGAL_UPDATED) : undefined;
  const url = absoluteUrl(path);
  const page: Thing = {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORGANIZATION_ID },
    primaryImageOfPage: { "@type": "ImageObject", url: absoluteUrl(image ?? SHARE_IMAGE.url) },
    ...(mainEntityId ? { mainEntity: { "@id": mainEntityId } } : {}),
    ...(legalUpdated ? { dateModified: legalUpdated.toISOString() } : {}),
  };

  if (!crumbs?.length) return [page];

  page.breadcrumb = { "@id": `${url}#breadcrumb` };
  const trail = [{ name: "Home", path: "/" }, ...crumbs];
  return [
    page,
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: trail.map((crumb, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: crumb.name,
        item: absoluteUrl(crumb.path),
      })),
    },
  ];
}

/** One case study. Only "company" projects are claimed as the organisation's own work. */
export function projectSchemaNode(project: Project): Thing {
  const url = absoluteUrl(projectPath(project.slug));
  return {
    "@type": "CreativeWork",
    "@id": `${url}#project`,
    url,
    name: project.title,
    headline: project.headline,
    alternativeHeadline: project.tagline,
    description: project.summary,
    genre: PROJECT_CATEGORY_LABELS[project.category],
    dateCreated: project.year,
    image: project.cover.src.startsWith("/") ? absoluteUrl(project.cover.src) : project.cover.src,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    ...(project.attribution === "company" ? { creator: { "@id": ORGANIZATION_ID } } : { disambiguatingDescription: ATTRIBUTION_LABELS.team }),
  };
}

/** Selected work as an ItemList of the published case studies. */
export function workSchema(portfolio: Project[]): Thing {
  const allTeam = portfolio.every((project) => project.attribution === "team");
  return {
    "@type": "ItemList",
    "@id": `${SITE_URL}/#work`,
    name: allTeam ? "Selected team experience" : "Selected work",
    itemListElement: portfolio.map((project, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: projectSchemaNode(project),
    })),
  };
}

/** Sectors served, for the home page graph. */
export function industriesSchema(industries: Industry[]): Thing {
  return {
    "@type": "ItemList",
    "@id": `${SITE_URL}/#industries`,
    name: "Industries",
    itemListElement: industries.map((industry, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: industry.name,
      description: industry.focus.join(", "),
    })),
  };
}

/** The services hub's list, pointing at the same Service nodes as the Organization's catalog. */
export function servicesListSchema(offerings: Offering[]): Thing {
  return {
    "@type": "ItemList",
    "@id": `${SITE_URL}/services#services`,
    name: "Services",
    itemListElement: offerings.map((offering, i) => ({ "@type": "ListItem", position: i + 1, item: { "@id": serviceId(offering) } })),
  };
}

/** The Journal's articles, each pointing at its BlogPosting node. */
export function articleListSchema(articles: { slug: string; title: string }[]): Thing {
  return {
    "@type": "ItemList",
    "@id": `${SITE_URL}/blog#articles`,
    name: "Journal articles",
    itemListElement: articles.map((article, i) => {
      const url = absoluteUrl(postPath(article.slug));
      return { "@type": "ListItem", position: i + 1, url, name: article.title };
    }),
  };
}
