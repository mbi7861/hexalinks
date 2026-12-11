/**
 * Capabilities and technologies: the capability strip under the home hero, the
 * two marquee rows on the Services page, the "Core technologies" count in the
 * Services page header, the organisation JSON-LD and /llms.txt.
 * `technologies` holds the equipment types Hexalinks dispatches.
 *
 * These are the BUILT-IN defaults. Once saved in the admin panel
 * (/admin/sections/stack) the site reads them from MongoDB instead — see
 * getStackSection() in src/lib/server/sections-repo.ts.
 */

export interface StackSectionContent {
  /** Show the capability strip (home) and the technology marquee (Services). */
  published: boolean;
  capabilities: string[];
  technologies: string[];
}

export const stackSectionDefaults: StackSectionContent = {
  published: true,
  capabilities: [
    "Truck Dispatching",
    "Rate Negotiation",
    "Fleet Operations",
    "Driver Coordination",
    "Broker Setup",
    "Invoicing & Billing",
    "Compliance Admin",
    "Weekly Reporting",
  ],
  // Shown as "Equipment we dispatch" on the Services page.
  technologies: ["Dry Van", "Reefer", "Flatbed", "Step Deck", "Hotshot", "Box Truck", "Power Only", "Heavy Haul"],
};
