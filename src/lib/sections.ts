/**
 * Editable page sections: keys, admin labels and the public pages each one
 * appears on (revalidated after a save). No server code — the admin UI uses it too.
 */
export const SECTION_KEYS = ["services", "ai", "process", "industries", "team", "stack", "principles"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTIONS: Record<SectionKey, { label: string; title: string; paths: string[]; layout?: boolean; headingOnly?: boolean }> = {
  // /about: the About habits can link to these sections' text.
  // Only a label, headline and intro — no items — so it isn't counted as content data.
  services: { label: "Services heading", title: "Services heading", paths: ["/", "/services", "/about"], headingOnly: true },
  ai: { label: "Why Hexalinks", title: "Why Hexalinks", paths: ["/", "/about"] },
  process: { label: "How we work", title: "How we work", paths: ["/", "/services", "/about", "/llms.txt"] },
  industries: { label: "Industries", title: "Industries", paths: ["/", "/services", "/about", "/llms.txt"] },
  // The organisation JSON-LD in the root layout lists the team, so every page refreshes.
  team: { label: "Team", title: "Team", paths: ["/", "/about", "/llms.txt"], layout: true },
  // Capabilities are in the organisation JSON-LD's knowsAbout, so every page refreshes.
  principles: { label: "About habits", title: "About habits", paths: ["/about"] },
  stack: { label: "Capabilities & tech", title: "Capabilities & technologies", paths: ["/", "/services", "/llms.txt"], layout: true },
};

export const isSectionKey = (value: unknown): value is SectionKey =>
  typeof value === "string" && (SECTION_KEYS as readonly string[]).includes(value);
