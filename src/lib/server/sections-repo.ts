import "server-only";
import type { z } from "zod";
import { collections } from "@/lib/server/db/collections";
import { publicRead } from "@/lib/server/public-read";
import { aiSectionDefaults, type AiSectionContent } from "@/data/ai-section";
import { stackSectionDefaults, type StackSectionContent } from "@/data/capabilities";
import { servicesSectionDefaults, type ServicesSectionContent } from "@/data/offerings";
import { industriesSectionDefaults, type IndustriesSectionContent } from "@/data/industries";
import { processSectionDefaults, type ProcessSectionContent } from "@/data/process";
import { principlesSectionDefaults, type PrinciplesSectionContent } from "@/data/principles";
import { teamSectionDefaults, type TeamSectionContent } from "@/data/team";
import type { SectionKey } from "@/lib/sections";
import {
  aiSectionSchema,
  industriesSectionSchema,
  principlesSectionSchema,
  processSectionSchema,
  servicesSectionSchema,
  stackSectionSchema,
  teamSectionSchema,
} from "@/lib/validation/admin";

/**
 * Editable page sections: one document per section in `site_sections`,
 * validated with zod on every write and again on every read. Until a section is
 * saved — or whenever the database is unreachable — the site shows the
 * built-in defaults from src/data, so nothing ever renders empty.
 */

export interface SectionContentMap {
  services: ServicesSectionContent;
  ai: AiSectionContent;
  process: ProcessSectionContent;
  industries: IndustriesSectionContent;
  team: TeamSectionContent;
  stack: StackSectionContent;
  principles: PrinciplesSectionContent;
}

const REGISTRY: { [K in SectionKey]: { schema: z.ZodType<SectionContentMap[K]>; defaults: SectionContentMap[K] } } = {
  services: { schema: servicesSectionSchema, defaults: servicesSectionDefaults },
  ai: { schema: aiSectionSchema, defaults: aiSectionDefaults },
  process: { schema: processSectionSchema, defaults: processSectionDefaults },
  industries: { schema: industriesSectionSchema, defaults: industriesSectionDefaults },
  team: { schema: teamSectionSchema, defaults: teamSectionDefaults },
  stack: { schema: stackSectionSchema, defaults: stackSectionDefaults },
  principles: { schema: principlesSectionSchema, defaults: principlesSectionDefaults },
};

export const sectionTag = (key: SectionKey) => `section:${key}`;

export function sectionSchema<K extends SectionKey>(key: K): z.ZodType<SectionContentMap[K]> {
  return REGISTRY[key].schema;
}

export interface SectionState<T> {
  content: T;
  /** null while the built-in text is in use (nothing saved yet). */
  updatedAt: string | null;
  updatedBy: string | null;
}

/** Admin read: the saved section, or the built-in text when nothing is saved. Throws if the database is down. */
export async function getSectionForAdmin<K extends SectionKey>(key: K): Promise<SectionState<SectionContentMap[K]>> {
  const { sections } = await collections();
  const doc = await sections.findOne({ _id: key });
  const parsed = doc ? REGISTRY[key].schema.safeParse(doc.content) : null;
  if (!doc || !parsed?.success) return { content: REGISTRY[key].defaults, updatedAt: null, updatedBy: null };
  return { content: parsed.data, updatedAt: doc.updatedAt.toISOString(), updatedBy: doc.updatedBy };
}

export async function saveSection<K extends SectionKey>(key: K, content: SectionContentMap[K], adminEmail: string): Promise<Date> {
  const { sections } = await collections();
  const updatedAt = new Date();
  await sections.updateOne({ _id: key }, { $set: { content, updatedAt, updatedBy: adminEmail } }, { upsert: true });
  return updatedAt;
}

/* ─────────────────────────────── Public site reads ─────────────────────────── */

async function loadSection<K extends SectionKey>(key: K): Promise<SectionContentMap[K]> {
  const { schema, defaults } = REGISTRY[key];
  const { sections } = await collections();
  const doc = await sections.findOne({ _id: key });
  if (!doc) return defaults;
  const parsed = schema.safeParse(doc.content);
  if (!parsed.success) {
    console.error(`[sections] stored "${key}" section failed validation; showing the built-in text`);
    return defaults;
  }
  return parsed.data;
}

/** Cached per section and tagged, so saving in the admin panel updates the site immediately. */
const cachedSection = <K extends SectionKey>(key: K) =>
  publicRead(() => loadSection(key), {
    label: `sections:${key}`,
    key: ["site-section", key],
    tags: [sectionTag(key)],
    revalidate: 300,
    fallback: REGISTRY[key].defaults,
  });

export const getServicesSection = cachedSection("services");
export const getAiSection = cachedSection("ai");
export const getProcessSection = cachedSection("process");
export const getIndustriesSection = cachedSection("industries");
export const getTeamSection = cachedSection("team");
export const getStackSection = cachedSection("stack");
export const getPrinciplesSection = cachedSection("principles");
