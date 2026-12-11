/**
 * Home and About page "The team" section — the people behind Hexalinks. Also
 * feeds the organisation JSON-LD (root layout) and /llms.txt.
 *
 * These are the BUILT-IN defaults. Once the section is saved in the admin panel
 * (/admin/sections/team) the site reads it from MongoDB instead — see
 * getTeamSection() in src/lib/server/sections-repo.ts.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Titles were given by Hexalinks on 12 Dec 2026. Photos live in public/team/
 * (320px square WebP, cropped to the face). Add a LinkedIn URL to show the
 * LinkedIn button on the back of a card; leave it "" to hide it.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export interface TeamMember {
  name: string;
  /** Verified job title, or "" when unconfirmed. */
  role: string;
  /** Discipline focus — safe to state from public profile signals. */
  focus: string;
  /** Short description shown in full on the front of the card (≤140 characters), or "". */
  bio: string;
  /** Skills the person publicly lists. */
  skills: string[];
  /** LinkedIn profile URL, or "". */
  linkedin: string;
  /** Photo URL (https:// or a /path on this site), or "" to show initials. */
  photo: string;
}

export interface TeamSectionContent {
  /** Show the section on the home and About pages. */
  published: boolean;
  eyebrow: string;
  /** One entry per headline line (1–2); empty lines are skipped. */
  headline: string[];
  description: string;
  /** Small print under the cards; optional. */
  note: string;
  members: TeamMember[];
}

export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const teamSectionDefaults: TeamSectionContent = {
  published: true,
  eyebrow: "The team",
  headline: ["The people", "behind Hexalinks."],
  description: "A dedicated operations team. You talk to the people who book your loads and handle your paperwork — not a call center.",
  note: "",
  members: [
    {
      name: "Logan Sinclair",
      role: "CEO",
      focus: "Leads Hexalinks and its carrier partnerships",
      bio: "Sets the direction for Hexalinks and makes sure every carrier gets a team that picks up the phone and fights for better rates.",
      skills: ["Carrier partnerships", "Business operations", "Broker relationships", "Client success", "Team building"],
      linkedin: "",
      photo: "/team/logan-sinclair-2.webp",
    },
    {
      name: "Bryan Copper",
      role: "Co-founder & Dispatch Manager",
      focus: "Runs the dispatch floor day to day",
      bio: "Leads the dispatchers who find loads, negotiate rates and keep drivers moving, from the first call to the signed POD.",
      skills: ["Load planning", "Rate negotiation", "Broker relations", "Driver communication", "Load boards", "Dispatch team leadership"],
      linkedin: "",
      photo: "/team/bryan-copper.webp",
    },
    {
      name: "Ryan Hayes",
      role: "CTO",
      focus: "The technology behind dispatch and back office",
      bio: "Runs the systems behind Hexalinks: load tracking, TMS and ELD integrations, automation and the reports carriers rely on each week.",
      skills: ["TMS & load board tools", "ELD integrations", "Load tracking", "Workflow automation", "Reporting", "Data security"],
      linkedin: "",
      photo: "/team/ryan-hayes.webp",
    },
    {
      name: "Carry Cabarrus",
      role: "Business Partner",
      focus: "Partnerships and growth",
      bio: "Works alongside the founders on growth, building relationships with carriers, brokers and partners across the United States.",
      skills: ["Business development", "Carrier relationships", "Broker network", "Strategic partnerships"],
      linkedin: "",
      photo: "/team/carry-cabarrus.webp",
    },
    {
      name: "Roman Alyee",
      role: "Head of Sales",
      focus: "Leads carrier sales and onboarding",
      bio: "Leads the sales team that brings new carriers to Hexalinks and makes sure each one starts with the right plan for their trucks.",
      skills: ["Carrier sales", "Onboarding", "Pricing & plans", "Sales team leadership", "Client relationships"],
      linkedin: "",
      photo: "/team/roman-alyee.webp",
    },
    {
      name: "Bronte Candi",
      role: "Sales Team",
      focus: "First point of contact for new carriers",
      bio: "Talks with owner-operators and fleets about their trucks and lanes, then gets them set up with a dedicated dispatcher fast.",
      skills: ["Carrier outreach", "Discovery calls", "Onboarding paperwork", "Follow-ups", "Customer care"],
      linkedin: "",
      photo: "/team/bronte-candi.webp",
    },
  ],
};
