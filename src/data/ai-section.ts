/**
 * Home page "Artificial intelligence" section.
 *
 * These are the BUILT-IN defaults. Once the section is saved in the admin panel
 * (/admin/ai-section) the site reads it from MongoDB instead — see
 * getAiSection() in src/lib/server/sections-repo.ts — and falls back to this
 * whenever nothing is saved or the database is unreachable.
 */

export interface AiWorkflowStep {
  title: string;
  /** Short labels shown under the title, joined with " · ". */
  details: string[];
}

export interface AiPoint {
  title: string;
  body: string;
}

export interface AiSectionContent {
  /** Show the section on the home page. */
  published: boolean;
  eyebrow: string;
  /** One entry per headline line (1–2); empty lines are skipped. */
  headline: string[];
  description: string;
  /** Small caps label at the top of the workflow card. */
  workflowLabel: string;
  steps: AiWorkflowStep[];
  /** Note under the workflow steps; optional. */
  footnote: string;
  /** Numbered points beside the card. */
  points: AiPoint[];
}

export const aiSectionDefaults: AiSectionContent = {
  published: true,
  eyebrow: "Why Hexalinks",
  headline: ["Not just a dispatcher.", "Your operations team."],
  description:
    "Most dispatch services stop at booking the load. We stay with it through delivery, paperwork and payment — and we run the rest of the back office too.",
  workflowLabel: "The life of a load",
  steps: [
    { title: "Find", details: ["DAT", "Truckstop", "Brokers"] },
    { title: "Negotiate & book", details: ["Rate", "Your approval", "Rate con"] },
    { title: "Move", details: ["Pickup", "Tracking", "Delivery"] },
    { title: "Get paid", details: ["BOL & POD", "Invoice", "Follow-up"] },
  ],
  footnote: "Dispatch-only, back-office-only or the full operation — choose the package that fits your business.",
  points: [
    {
      title: "Complete operations support",
      body: "Dispatch, fleet coordination, driver management, billing and compliance admin under one roof.",
    },
    {
      title: "Less paperwork for you",
      body: "We take the daily admin off fleet owners — rate cons, carrier packets, BOLs, PODs and invoices.",
    },
    {
      title: "Better fleet utilization",
      body: "Smarter load planning and backhauls mean fewer empty miles and less unnecessary downtime.",
    },
    {
      title: "Transparent communication",
      body: "Regular updates and weekly reports, so you always know where your trucks and your revenue stand.",
    },
  ],
};
