/**
 * About page "How we work" habits.
 *
 * A habit's text can be its own, or linked to a sentence already published in
 * another section — so the About page never drifts from the rest of the site
 * when those sections are edited.
 *
 * These are the BUILT-IN defaults. Once saved in the admin panel
 * (/admin/sections/principles) the site reads them from MongoDB instead.
 */

import { numberWord } from "@/lib/utils";

export const PRINCIPLE_SOURCES = ["custom", "services", "process", "team", "ai"] as const;
export type PrincipleSource = (typeof PRINCIPLE_SOURCES)[number];

export const PRINCIPLE_SOURCE_LABELS: Record<PrincipleSource, string> = {
  custom: "Own text",
  services: "Services intro",
  process: "How we work intro",
  team: "Team intro",
  ai: "Why Hexalinks point",
};

export interface PrincipleItem {
  title: string;
  /** Where the text comes from; "custom" uses `body`. */
  source: PrincipleSource;
  /** Which AI section point (0-based) when source is "ai". */
  aiPoint: number;
  /** Own text — also the fallback if a linked text is missing. */
  body: string;
}

export interface PrinciplesSectionContent {
  /** Show the section on the About page. */
  published: boolean;
  eyebrow: string;
  /** 1–2 lines; "{count}" becomes the number of habits as a word ("Four"). */
  headline: string[];
  principles: PrincipleItem[];
}

/** The live texts a habit can link to. */
export interface PrincipleSourceTexts {
  services: string;
  process: string;
  team: string;
  aiPoints: { title: string; body: string }[];
}

export const principlesSectionDefaults: PrinciplesSectionContent = {
  published: true,
  eyebrow: "How we work",
  headline: ["{count} commitments", "to every carrier."],
  principles: [
    {
      title: "You approve every load",
      source: "custom",
      aiPoint: 0,
      body: "We negotiate and present the load. Nothing is booked until you say yes.",
    },
    {
      title: "Keep the trucks moving",
      source: "ai",
      aiPoint: 2,
      body: "Smarter load planning and backhauls mean fewer empty miles and less unnecessary downtime.",
    },
    {
      title: "Communicate in the open",
      source: "ai",
      aiPoint: 3,
      body: "Regular updates and weekly reports, so you always know where your trucks and your revenue stand.",
    },
    {
      title: "Grow with the fleet",
      source: "custom",
      aiPoint: 0,
      body: "Support that scales from a single owner-operator to an outsourced department for a 100-truck fleet.",
    },
  ],
};

/** The text a habit shows right now. */
export function principleText(item: PrincipleItem, sources: PrincipleSourceTexts): string {
  const linked =
    item.source === "services"
      ? sources.services
      : item.source === "process"
        ? sources.process
        : item.source === "team"
          ? sources.team
          : item.source === "ai"
            ? sources.aiPoints[item.aiPoint]?.body
            : "";
  return linked?.trim() || item.body;
}

/** "{count} habits" → "Four habits". */
export const principlesHeadline = (lines: string[], count: number) =>
  lines.map((line) => line.replace(/\{count\}/g, numberWord(count))).filter((line) => line.trim());
