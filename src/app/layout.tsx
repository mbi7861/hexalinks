import type { Metadata, Viewport } from "next";
import { suisseIntl } from "@/lib/fonts";
import { CursorProvider } from "@/providers/CursorProvider";
import { COMPANY } from "@/data/site";
import { KEYWORDS, SITE_URL, SITE_VERIFICATION } from "@/data/seo";
import { BRAND_PAPER } from "@/components/brand/brand";
import { SHARE_IMAGE, organizationSchema, schemaGraph, websiteSchema } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import SiteChrome from "@/components/layout/SiteChrome";
import { getPublishedOfferings } from "@/lib/server/services-repo";
import { getStackSection, getTeamSection } from "@/lib/server/sections-repo";
import { SmoothScrollProvider } from "@/providers/SmoothScrollProvider";
import { SoundProvider } from "@/providers/SoundProvider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${COMPANY.name} | Truck Dispatch & Fleet Back Office`,
    template: `%s | ${COMPANY.name}`,
  },
  description: COMPANY.about,
  applicationName: COMPANY.name,
  keywords: KEYWORDS,
  authors: [{ name: COMPANY.name, url: SITE_URL }],
  creator: COMPANY.name,
  publisher: COMPANY.name,
  category: "technology",
  formatDetection: { email: false, address: false, telephone: false },
  // No root canonical: it would be inherited by any page that forgets to set
  // one and point it at the home page. createMetadata() sets it per page.
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: COMPANY.name,
    title: COMPANY.name,
    description: COMPANY.about,
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image" },
  // Robots are set per page by createMetadata(); a root value would clash with
  // the noindex Next adds to the 404 page.
  verification: {
    google: SITE_VERIFICATION.google,
    yandex: SITE_VERIFICATION.yandex,
    ...(SITE_VERIFICATION.bing ? { other: { "msvalidate.01": SITE_VERIFICATION.bing } } : {}),
  },
};

export const viewport: Viewport = {
  themeColor: BRAND_PAPER,
  colorScheme: "light",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [offerings, team, stack] = await Promise.all([getPublishedOfferings(), getTeamSection(), getStackSection()]);
  // Footer service links: a service's own page when it has one, otherwise its panel on /services.
  const serviceLinks = offerings
    .filter((offering) => offering.page)
    .slice(0, 5)
    .map((offering) => ({ label: offering.title, href: offering.page as string }));

  return (
    <html lang="en">
      <body className={`${suisseIntl.variable} font-sans antialiased`}>
        {/* Scroll-reveal wrappers are server-rendered at opacity:0 and only
            revealed by framer-motion. Without JS that would leave the page
            blank, so force every animated element visible in that case. */}
        <noscript>
          <style
            dangerouslySetInnerHTML={{
              __html:
                '[style*="opacity:0"],[style*="opacity: 0"]{opacity:1!important;transform:none!important;clip-path:none!important}',
            }}
          />
        </noscript>

        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-brand-deep focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to content
        </a>

        <SmoothScrollProvider>
          <SoundProvider>
            <CursorProvider>
              {/* Navbar, footer, backdrop and transitions — skipped on /admin. */}
              <SiteChrome serviceLinks={serviceLinks}>{children}</SiteChrome>
            </CursorProvider>
          </SoundProvider>
        </SmoothScrollProvider>

        {/* Organization + WebSite graph. Every field comes from src/data — see
            organizationSchema() for what is (and is deliberately not) claimed. */}
        <JsonLd data={schemaGraph(organizationSchema(offerings, team.members, stack.capabilities), websiteSchema())} />
      </body>
    </html>
  );
}
