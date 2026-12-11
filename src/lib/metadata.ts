import type { Metadata } from "next";
import { COMPANY } from "@/data/site";
import { SITE_URL } from "@/data/seo";
import { SHARE_IMAGE, absoluteUrl, robotsFor } from "@/lib/seo";

const siteConfig = {
  name: COMPANY.name,
  description:
    "Hexalinks provides truck dispatching, fleet operations management and transportation back-office support for owner-operators and trucking fleets across the United States.",
};

export function createMetadata({
  title,
  description,
  path = "/",
  absoluteTitle,
  type = "website",
  publishedTime,
  modifiedTime,
  authors,
  image,
  markdownPath,
}: {
  title?: string;
  description?: string;
  path?: string;
  /** Use the title verbatim instead of appending the site name. */
  absoluteTitle?: string;
  type?: "website" | "article";
  /** ISO date, article pages only. */
  publishedTime?: string;
  /** ISO date the article last changed, article pages only. */
  modifiedTime?: string;
  authors?: string[];
  /** Page-specific share image (absolute URL); defaults to the site image. */
  image?: { url: string; alt: string };
  /** A Markdown version of the page for AI agents, linked as rel="alternate". */
  markdownPath?: string;
}): Metadata {
  const fullTitle =
    absoluteTitle ?? (title ? `${title} | ${siteConfig.name}` : siteConfig.name);
  const desc = description || siteConfig.description;
  const canonicalPath = path || "/";

  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: fullTitle },
    description: desc,
    alternates: { canonical: canonicalPath, ...(markdownPath ? { types: { "text/markdown": markdownPath } } : {}) },
    // A page-level `openGraph` replaces the root one wholesale, so the share
    // image is set here explicitly (Twitter inherits it from Open Graph).
    openGraph: {
      title: fullTitle,
      description: desc,
      url: absoluteUrl(canonicalPath),
      siteName: siteConfig.name,
      locale: "en_US",
      type,
      images: [image ?? SHARE_IMAGE],
      ...(type === "article" ? { publishedTime, modifiedTime, authors } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: desc,
    },
    robots: robotsFor(canonicalPath),
  };
}
