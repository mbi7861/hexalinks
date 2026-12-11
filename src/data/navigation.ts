import { COMPANY, CONTACT_INFO, SOCIAL_LINKS, phoneHref } from "@/data/site";

export interface NavLink {
  label: string;
  href: string;
}

/** Primary navigation. `href` values all map to existing routes. */
export const navLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "How it works", href: "/services#process" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

/**
 * Footer link groups. `serviceLinks` are the published services, each linking
 * to its own /services/[slug] page when it has one (built in the root layout
 * from the database), so every page links to the commercial pages.
 */
export const footerGroups = (serviceLinks: NavLink[]): { title: string; links: NavLink[] }[] => [
  {
    title: "Company",
    links: [
      { label: "About Hexalinks", href: "/about" },
      { label: "Our team", href: "/about#team" },
    ],
  },
  {
    title: "Services",
    links: [{ label: "All services", href: "/services" }, ...serviceLinks],
  },
  {
    title: "Carriers",
    links: [
      { label: "How it works", href: "/services#process" },
      { label: "Who we serve", href: "/services#industries" },
      { label: "Equipment we dispatch", href: "/services#equipment" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: "Get started", href: "/contact" },
      { label: "Email us", href: `mailto:${CONTACT_INFO.email}` },
      { label: `Call ${CONTACT_INFO.phone}`, href: phoneHref },
      // The company's own profiles on every page, so people and crawlers can
      // connect them to this site (they're also the Organization `sameAs`).
      ...SOCIAL_LINKS.map((link) => ({ label: `${COMPANY.shortName} on ${link.label}`, href: link.href })),
    ],
  },
];
