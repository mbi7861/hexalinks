/**
 * Home page "How we work" section, and the stages behind the Services page
 * process track, the About/Services stage counts and /llms.txt.
 *
 * These are the BUILT-IN defaults. Once the section is saved in the admin panel
 * (/admin/sections/process) the site reads it from MongoDB instead — see
 * getProcessSection() in src/lib/server/sections-repo.ts.
 */

export interface ProcessStage {
  title: string;
  description: string;
  /** Concrete artefacts handed over at the end of the stage. */
  deliverables: string[];
}

export interface ProcessSectionContent {
  /** Show the "How we work" section on the home page. */
  published: boolean;
  eyebrow: string;
  /** One entry per headline line (1–2); empty lines are skipped. */
  headline: string[];
  description: string;
  ctaLabel: string;
  /** Site path (/contact) or full https:// link. */
  ctaHref: string;
  stages: ProcessStage[];
}

/** "01", "02", … */
export const stageNumber = (index: number) => String(index + 1).padStart(2, "0");

export const processSectionDefaults: ProcessSectionContent = {
  published: true,
  eyebrow: "How it works",
  headline: ["From sign-up to", "paid invoices."],
  description:
    "Here's exactly what happens after you hire Hexalinks. You approve every load, and you always know where your trucks and your money are.",
  ctaLabel: "Get started",
  ctaHref: "/contact",
  stages: [
    {
      title: "Onboarding",
      description:
        "We collect your company information, MC authority details, insurance documents, equipment specs, preferred lanes and operating requirements.",
      deliverables: ["MC & insurance docs", "Equipment profile", "Preferred lanes"],
    },
    {
      title: "Carrier & broker setup",
      description: "We organize your carrier packet and handle broker onboarding and the documentation each broker requires.",
      deliverables: ["Carrier packet", "Broker setups", "Factoring coordination"],
    },
    {
      title: "Load sourcing & booking",
      description:
        "Our dispatchers search available freight, evaluate rates and negotiate with brokers. We present each load for your approval and book it once you say yes.",
      deliverables: ["Negotiated rates", "Your approval first", "Rate confirmations"],
    },
    {
      title: "Driver coordination",
      description: "We send pickup and delivery instructions to the driver, monitor load progress and keep everyone updated until it delivers.",
      deliverables: ["Pickup & delivery info", "Load tracking", "Broker updates"],
    },
    {
      title: "Paperwork & billing",
      description:
        "We collect rate confirmations, BOLs and PODs, prepare and submit invoices, and follow up on outstanding payments.",
      deliverables: ["BOL & POD", "Invoices submitted", "Payment follow-up"],
    },
    {
      title: "Reporting",
      description: "You get regular operational summaries, revenue reports and truck utilization updates, so decisions are based on numbers.",
      deliverables: ["Weekly revenue report", "Utilization", "Performance updates"],
    },
  ],
};
