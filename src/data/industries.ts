/**
 * Home page "Who we serve" section — the kinds of carriers Hexalinks works with. Also feeds the Services page,
 * the About/Services counts, the home page JSON-LD and /llms.txt.
 *
 * These are the BUILT-IN defaults. Once the section is saved in the admin panel
 * (/admin/sections/industries) the site reads it from MongoDB instead — see
 * getIndustriesSection() in src/lib/server/sections-repo.ts.
 */

/** Line icons available for a sector card (IndustryGlyph). */
export const INDUSTRY_ICONS = [
  "health",
  "property",
  "education",
  "automotive",
  "fitness",
  "commerce",
  "social",
  "services",
  "startup",
  "finance",
  "logistics",
  "travel",
] as const;

export type IndustryIcon = (typeof INDUSTRY_ICONS)[number];

export const INDUSTRY_ICON_LABELS: Record<IndustryIcon, string> = {
  health: "Health",
  property: "Property",
  education: "Education",
  automotive: "Automotive",
  fitness: "Fitness",
  commerce: "Commerce",
  social: "Social",
  services: "Services",
  startup: "Startup",
  finance: "Finance",
  logistics: "Logistics",
  travel: "Travel",
};

export interface Industry {
  name: string;
  icon: IndustryIcon;
  /** What building for this sector usually involves — short labels. */
  focus: string[];
}

export interface IndustriesSectionContent {
  /** Show the section on the home and Services pages. */
  published: boolean;
  eyebrow: string;
  /** One entry per headline line (1–2); empty lines are skipped. */
  headline: string[];
  description: string;
  industries: Industry[];
}

export const industriesSectionDefaults: IndustriesSectionContent = {
  published: true,
  eyebrow: "Who we serve",
  headline: ["From one truck", "to a hundred."],
  description:
    "Owner-operators come to us for reliable dispatch. Established fleets come to us to outsource their whole dispatch and back-office department.",
  industries: [
    { name: "Owner-Operators", icon: "logistics", focus: ["Load booking & dispatch", "Rate negotiation", "Less time on the phone"] },
    { name: "Small Fleets", icon: "automotive", focus: ["Multi-truck dispatch", "Driver coordination", "Invoicing"] },
    { name: "Medium-Sized Fleets", icon: "services", focus: ["Complete back office", "Fleet scheduling", "Weekly reporting"] },
    { name: "Large Trucking Companies", icon: "property", focus: ["Outsourced operations team", "Dedicated dispatchers", "Scalable support"] },
    { name: "New MC Authorities", icon: "startup", focus: ["Carrier packet", "Broker setup", "First loads booked"] },
    { name: "Established Carriers", icon: "finance", focus: ["Administrative support", "Collections", "Compliance tracking"] },
  ],
};
