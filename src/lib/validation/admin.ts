import { z } from "zod";
import type { AiSectionContent } from "@/data/ai-section";
import type { StackSectionContent } from "@/data/capabilities";
import type { Post, PostBlock } from "@/data/journal";
import { INDUSTRY_ICONS, type IndustriesSectionContent } from "@/data/industries";
import { PROJECT_CATEGORIES, type Project } from "@/data/portfolio";
import type { ProcessSectionContent } from "@/data/process";
import { PRINCIPLE_SOURCES, type PrinciplesSectionContent } from "@/data/principles";
import type { TeamSectionContent } from "@/data/team";
import { OFFERING_GLYPHS, RETIRED_SERVICE_SLUGS, type ServicePage, type ServicesSectionContent } from "@/data/offerings";
import { serviceOptions } from "@/data/inquiry";
import { passwordPolicyError } from "@/lib/auth/password-policy";

/**
 * Admin input schemas — used by the editor for live feedback and again by the
 * server actions, which never trust what the browser sends.
 */

export const SERVICE_LIMITS = {
  title: { min: 2, max: 60 },
  description: { min: 20, max: 260 },
  tags: { min: 1, max: 8, length: 32 },
  href: { max: 200 },
} as const;

const tag = z
  .string()
  .trim()
  .min(1, "Tags can't be empty.")
  .max(SERVICE_LIMITS.tags.length, `Tags can be at most ${SERVICE_LIMITS.tags.length} characters.`);

export const serviceInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(SERVICE_LIMITS.title.min, "Give the service a title.")
    .max(SERVICE_LIMITS.title.max, `Keep the title under ${SERVICE_LIMITS.title.max} characters.`),
  description: z
    .string()
    .trim()
    .min(SERVICE_LIMITS.description.min, `Write at least ${SERVICE_LIMITS.description.min} characters.`)
    .max(SERVICE_LIMITS.description.max, `Keep it under ${SERVICE_LIMITS.description.max} characters.`),
  glyph: z.enum(OFFERING_GLYPHS, { errorMap: () => ({ message: "Pick an icon." }) }),
  tags: z
    .array(tag)
    .min(SERVICE_LIMITS.tags.min, "Add at least one tag.")
    .max(SERVICE_LIMITS.tags.max, `Use at most ${SERVICE_LIMITS.tags.max} tags.`)
    .refine(
      (tags) => new Set(tags.map((value) => value.toLowerCase())).size === tags.length,
      "Tags must be unique."
    ),
  href: z
    .string()
    .trim()
    .max(SERVICE_LIMITS.href.max, "That link is too long.")
    .refine(
      (value) => value === "" || /^\/(?!\/)[\w\-./#?=&%]*$/.test(value) || /^https:\/\/[^\s]+$/.test(value),
      "Use a site path like /contact or a full https:// link."
    ),
  published: z.boolean(),
});

export type ServiceInput = z.infer<typeof serviceInputSchema>;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email.")
  .max(254, "That email is too long.")
  .email("That doesn't look like a valid email.");

const newPassword = z.string().superRefine((value, context) => {
  const problem = passwordPolicyError(value);
  if (problem) context.addIssue({ code: z.ZodIssueCode.custom, message: problem });
});

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z][a-z0-9._-]{2,19}$/, "3–20 characters: letters, numbers, dot, dash or underscore, starting with a letter.");

/** 6-digit code from the email. */
export const emailCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code from the email.");

export const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(3, "Enter your username or email.").max(254),
  // Sign-in only checks presence — the policy applies when a password is set.
  password: z.string().min(1, "Enter your password.").max(128),
});

export const verifyCodeSchema = z.object({
  code: emailCodeSchema,
  trustDevice: z.boolean(),
});

export const setupEmailSchema = z.object({ email: emailSchema });

export const setupAccountSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name.").max(60, "Keep the name under 60 characters."),
    username: usernameSchema,
    password: newPassword,
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, { path: ["confirm"], message: "Passwords don't match." });

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password.").max(128),
    password: newPassword,
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, { path: ["confirm"], message: "Passwords don't match." })
  .refine((data) => data.password !== data.current, {
    path: ["password"],
    message: "Choose a password different from the current one.",
  });

/* ─────────────────────────────────── AI section ───────────────────────────── */

export const AI_SECTION_LIMITS = {
  eyebrow: { min: 2, max: 40 },
  headlineLine: { min: 2, max: 48 },
  description: { min: 20, max: 320 },
  workflowLabel: { min: 2, max: 40 },
  steps: { min: 2, max: 6 },
  stepTitle: { min: 2, max: 40 },
  stepDetails: { max: 6, length: 24 },
  footnote: { max: 200 },
  points: { min: 1, max: 6 },
  pointTitle: { min: 2, max: 70 },
  pointBody: { min: 20, max: 240 },
} as const;

const L = AI_SECTION_LIMITS;
const text = (limits: { min: number; max: number }, name: string) =>
  z
    .string()
    .trim()
    .min(limits.min, limits.min <= 2 ? `Add ${name}.` : `Write at least ${limits.min} characters.`)
    .max(limits.max, `Keep it under ${limits.max} characters.`);

/** 1–2 headline lines; the first is required. */
const headlineSchema = (maxPerLine: number) =>
  z
    .array(z.string().trim().max(maxPerLine, `Keep each line under ${maxPerLine} characters.`))
    .min(1)
    .max(2)
    .superRefine((lines, context) => {
      if ((lines[0] ?? "").length < 2) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: [0], message: "Add the headline." });
      }
    });

/** Short chip labels (deliverables, focus areas…), unique case-insensitively. */
const labelList = (
  { min, max, length }: { min: number; max: number; length: number },
  noun: string,
  plural = `${noun}s`
) =>
  z
    .array(z.string().trim().min(1).max(length, `Labels can be at most ${length} characters.`))
    .min(min, min === 1 ? `Add at least one ${noun}.` : `Add at least ${min} ${plural}.`)
    .max(max, `Use at most ${max} ${plural}.`)
    .refine((items) => new Set(items.map((item) => item.toLowerCase())).size === items.length, "Labels must be unique.");

/** A site path like /contact or a full https:// link. */
const linkSchema = z
  .string()
  .trim()
  .min(1, "Add a link.")
  .max(200, "That link is too long.")
  .refine(
    (value) => /^\/(?!\/)[\w\-./#?=&%]*$/.test(value) || /^https:\/\/[^\s]+$/.test(value),
    "Use a site path like /contact or a full https:// link."
  );

export const aiSectionSchema = z.object({
  published: z.boolean(),
  eyebrow: text(L.eyebrow, "a label"),
  headline: headlineSchema(L.headlineLine.max),
  description: text(L.description, "a description"),
  workflowLabel: text(L.workflowLabel, "a label"),
  steps: z
    .array(
      z.object({
        title: text(L.stepTitle, "a step name"),
        details: z
          .array(z.string().trim().min(1).max(L.stepDetails.length, `Labels can be at most ${L.stepDetails.length} characters.`))
          .max(L.stepDetails.max, `Use at most ${L.stepDetails.max} labels.`),
      })
    )
    .min(L.steps.min, `Keep at least ${L.steps.min} steps.`)
    .max(L.steps.max, `Use at most ${L.steps.max} steps.`),
  footnote: z.string().trim().max(L.footnote.max, `Keep it under ${L.footnote.max} characters.`),
  points: z
    .array(z.object({ title: text(L.pointTitle, "a title"), body: text(L.pointBody, "a description") }))
    .min(L.points.min, `Keep at least ${L.points.min} point.`)
    .max(L.points.max, `Use at most ${L.points.max} points.`),
}) satisfies z.ZodType<AiSectionContent>;

/* ─────────────────────────────────── How we work ──────────────────────────── */

export const PROCESS_SECTION_LIMITS = {
  eyebrow: { min: 2, max: 40 },
  headlineLine: { min: 2, max: 40 },
  description: { min: 20, max: 220 },
  ctaLabel: { min: 2, max: 32 },
  stages: { min: 2, max: 8 },
  stageTitle: { min: 2, max: 32 },
  stageDescription: { min: 20, max: 240 },
  deliverables: { min: 1, max: 6, length: 32 },
} as const;

const P = PROCESS_SECTION_LIMITS;

export const processSectionSchema = z.object({
  published: z.boolean(),
  eyebrow: text(P.eyebrow, "a label"),
  headline: headlineSchema(P.headlineLine.max),
  description: text(P.description, "a description"),
  ctaLabel: text(P.ctaLabel, "button text"),
  ctaHref: linkSchema,
  stages: z
    .array(
      z.object({
        title: text(P.stageTitle, "a stage name"),
        description: text(P.stageDescription, "a description"),
        deliverables: labelList(P.deliverables, "deliverable"),
      })
    )
    .min(P.stages.min, `Keep at least ${P.stages.min} stages.`)
    .max(P.stages.max, `Use at most ${P.stages.max} stages.`),
}) satisfies z.ZodType<ProcessSectionContent>;

/* ─────────────────────────────────── Industries ───────────────────────────── */

export const INDUSTRIES_SECTION_LIMITS = {
  eyebrow: { min: 2, max: 40 },
  headlineLine: { min: 2, max: 48 },
  description: { min: 20, max: 260 },
  industries: { min: 1, max: 12 },
  name: { min: 2, max: 40 },
  focus: { min: 1, max: 5, length: 32 },
} as const;

const I = INDUSTRIES_SECTION_LIMITS;

export const industriesSectionSchema = z.object({
  published: z.boolean(),
  eyebrow: text(I.eyebrow, "a label"),
  headline: headlineSchema(I.headlineLine.max),
  description: text(I.description, "a description"),
  industries: z
    .array(
      z.object({
        name: text(I.name, "a sector name"),
        icon: z.enum(INDUSTRY_ICONS, { errorMap: () => ({ message: "Pick an icon." }) }),
        focus: labelList(I.focus, "focus area"),
      })
    )
    .min(I.industries.min, "Keep at least one sector.")
    .max(I.industries.max, `Use at most ${I.industries.max} sectors.`)
    .superRefine((items, context) => {
      const seen = new Set<string>();
      items.forEach((item, index) => {
        const key = item.name.trim().toLowerCase();
        if (key && seen.has(key)) {
          context.addIssue({ code: z.ZodIssueCode.custom, path: [index, "name"], message: "Another sector already has this name." });
        }
        seen.add(key);
      });
    }),
}) satisfies z.ZodType<IndustriesSectionContent>;

/* ───────────────────────────────────── Team ───────────────────────────────── */

export const TEAM_SECTION_LIMITS = {
  eyebrow: { min: 2, max: 40 },
  headlineLine: { min: 2, max: 40 },
  description: { min: 20, max: 220 },
  note: { max: 200 },
  members: { min: 1, max: 12 },
  name: { min: 2, max: 60 },
  role: { max: 60 },
  focus: { min: 2, max: 60 },
  bio: { max: 140 },
  skills: { min: 0, max: 8, length: 24 },
} as const;

const T = TEAM_SECTION_LIMITS;

export const teamSectionSchema = z.object({
  published: z.boolean(),
  eyebrow: text(T.eyebrow, "a label"),
  headline: headlineSchema(T.headlineLine.max),
  description: text(T.description, "a description"),
  note: z.string().trim().max(T.note.max, `Keep it under ${T.note.max} characters.`),
  members: z
    .array(
      z.object({
        name: text(T.name, "a name"),
        role: z.string().trim().max(T.role.max, `Keep it under ${T.role.max} characters.`),
        focus: text(T.focus, "a focus"),
        bio: z.string().trim().max(T.bio.max, `Keep it under ${T.bio.max} characters.`),
        skills: labelList(T.skills, "skill"),
        linkedin: z
          .string()
          .trim()
          .max(200, "That link is too long.")
          .refine(
            (value) => value === "" || /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/[^\s]+$/i.test(value),
            "Use a LinkedIn profile link, like https://www.linkedin.com/in/name/."
          ),
        photo: z
          .string()
          .trim()
          .max(500, "That link is too long.")
          .refine((value) => value === "" || /^https:\/\/[^\s]+$/.test(value) || /^\/(?!\/)[^\s]*$/.test(value), "Use an https:// image link or a /path on this site."),
      })
    )
    .min(T.members.min, "Keep at least one person.")
    .max(T.members.max, `Use at most ${T.members.max} people.`),
}) satisfies z.ZodType<TeamSectionContent>;

/* ─────────────────────────────── Services heading ─────────────────────────── */

export const SERVICES_SECTION_LIMITS = {
  eyebrow: { min: 2, max: 40 },
  headlineLine: { min: 2, max: 40 },
  description: { min: 20, max: 220 },
} as const;

export const servicesSectionSchema = z.object({
  published: z.boolean(),
  eyebrow: text(SERVICES_SECTION_LIMITS.eyebrow, "a label"),
  pageEyebrow: text(SERVICES_SECTION_LIMITS.eyebrow, "a label"),
  headline: headlineSchema(SERVICES_SECTION_LIMITS.headlineLine.max),
  description: text(SERVICES_SECTION_LIMITS.description, "a description"),
}) satisfies z.ZodType<ServicesSectionContent>;

/* ───────────────────────────── Capabilities & technologies ──────────────────── */

export const STACK_SECTION_LIMITS = {
  capabilities: { min: 3, max: 16, length: 32 },
  technologies: { min: 3, max: 30, length: 24 },
} as const;

export const stackSectionSchema = z.object({
  published: z.boolean(),
  capabilities: labelList(STACK_SECTION_LIMITS.capabilities, "capability", "capabilities"),
  technologies: labelList(STACK_SECTION_LIMITS.technologies, "technology", "technologies"),
}) satisfies z.ZodType<StackSectionContent>;

/* ─────────────────────────────────── About habits ─────────────────────────── */

export const PRINCIPLES_SECTION_LIMITS = {
  eyebrow: { min: 2, max: 40 },
  headlineLine: { min: 2, max: 40 },
  principles: { min: 1, max: 8 },
  title: { min: 2, max: 60 },
  body: { min: 20, max: 240 },
} as const;

const PR = PRINCIPLES_SECTION_LIMITS;

export const principlesSectionSchema = z.object({
  published: z.boolean(),
  eyebrow: text(PR.eyebrow, "a label"),
  headline: headlineSchema(PR.headlineLine.max),
  principles: z
    .array(
      z
        .object({
          title: text(PR.title, "a title"),
          source: z.enum(PRINCIPLE_SOURCES),
          aiPoint: z.number().int().min(0).max(5),
          body: z.string().trim().max(PR.body.max, `Keep it under ${PR.body.max} characters.`),
        })
        .superRefine((item, context) => {
          // Own text is required; linked habits keep it only as a fallback.
          if (item.source === "custom" && item.body.length < PR.body.min) {
            context.addIssue({ code: z.ZodIssueCode.custom, path: ["body"], message: `Write at least ${PR.body.min} characters.` });
          }
        })
    )
    .min(PR.principles.min, "Keep at least one habit.")
    .max(PR.principles.max, `Use at most ${PR.principles.max} habits.`),
}) satisfies z.ZodType<PrinciplesSectionContent>;

/* ───────────────────────────────────── Projects ───────────────────────────── */

export const PROJECT_LIMITS = {
  slug: { max: 60 },
  title: { min: 2, max: 60 },
  tagline: { min: 2, max: 80 },
  summary: { min: 20, max: 300 },
  headline: { min: 8, max: 140 },
  story: { min: 40, max: 1200 },
  step: { title: { min: 2, max: 60 }, body: { min: 10, max: 320 } },
  process: { min: 1, max: 8 },
  featuresTitle: { min: 4, max: 100 },
  features: { min: 1, max: 6 },
  screens: { max: 12 },
  alt: { min: 2, max: 140 },
  showcase: { title: { min: 4, max: 100 }, body: { min: 20, max: 600 } },
  quote: { min: 20, max: 400 },
} as const;

const PL = PROJECT_LIMITS;
const HTTPS = /^https:\/\/[^\s]+$/;
const SITE_PATH = /^\/(?!\/)[^\s]*$/;

const mediaUrl = z
  .string()
  .trim()
  .min(1, "Add an image link.")
  .max(500, "That link is too long.")
  .refine((value) => HTTPS.test(value) || SITE_PATH.test(value), "Use an https:// link or a /path on this site.");

const mediaImage = z.object({
  src: mediaUrl,
  alt: text(PL.alt, "a short description"),
});

const projectStep = z.object({
  title: text(PL.step.title, "a title"),
  body: text(PL.step.body, "a description"),
});

export const projectSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(PL.slug.max, `Keep it under ${PL.slug.max} characters.`)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and single dashes — like wow-learn-app."),
  title: text(PL.title, "a title"),
  tagline: text(PL.tagline, "a tagline"),
  summary: text(PL.summary, "a summary"),
  category: z.enum(PROJECT_CATEGORIES, { errorMap: () => ({ message: "Pick a category." }) }),
  attribution: z.enum(["team", "company"], { errorMap: () => ({ message: "Pick an attribution." }) }),
  year: z.string().trim().regex(/^(19|20)\d{2}$/, "Use a four-digit year."),
  published: z.boolean(),
  featured: z.boolean(),
  cover: mediaImage,
  headline: text(PL.headline, "a headline"),
  heroImage: mediaImage,
  video: z
    .string()
    .trim()
    .max(500, "That link is too long.")
    .refine((value) => value === "" || HTTPS.test(value), "Use an https:// link to a video file or YouTube."),
  challenge: text(PL.story, "the challenge"),
  solution: text(PL.story, "the solution"),
  deliverables: text(PL.story, "the deliverables"),
  process: z
    .array(projectStep)
    .min(PL.process.min, "Add at least one step.")
    .max(PL.process.max, `Use at most ${PL.process.max} steps.`),
  featuresTitle: text(PL.featuresTitle, "a heading"),
  features: z
    .array(projectStep)
    .min(PL.features.min, "Add at least one feature.")
    .max(PL.features.max, `Use at most ${PL.features.max} features.`),
  screens: z.array(mediaImage).max(PL.screens.max, `Use at most ${PL.screens.max} screens.`),
  showcase: z
    .object({
      title: text(PL.showcase.title, "a title"),
      body: text(PL.showcase.body, "a description"),
      orientation: z.enum(["portrait", "landscape"]),
    })
    .nullable(),
  testimonial: z
    .object({
      quote: text(PL.quote, "the quote"),
      name: text({ min: 2, max: 60 }, "a name"),
      role: z.string().trim().max(60, "Keep it under 60 characters."),
      photo: z
        .string()
        .trim()
        .max(500, "That link is too long.")
        .refine((value) => value === "" || HTTPS.test(value) || SITE_PATH.test(value), "Use an https:// link or a /path on this site."),
    })
    .nullable(),
}) satisfies z.ZodType<Project>;

/* ───────────────────────────────────── Journal ────────────────────────────── */

export const POST_LIMITS = {
  slug: { max: 80 },
  title: { min: 4, max: 140 },
  excerpt: { min: 20, max: 300 },
  topic: { min: 2, max: 40 },
  tags: { min: 0, max: 8, length: 32 },
  blocks: { min: 1, max: 300 },
  text: { max: 6000 },
  heading: { max: 160 },
  listItems: { max: 60, length: 1200 },
  table: { columns: 6, rows: 40, cell: 400 },
  code: { max: 20000 },
  caption: { max: 300 },
  seoTitle: { max: 70 },
  seoDescription: { max: 170 },
} as const;

const PO = POST_LIMITS;
const required = (max: number, message: string) => z.string().trim().min(1, message).max(max, `Keep it under ${max} characters.`);
const optional = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters.`);

const postBlockSchema: z.ZodType<PostBlock> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: required(PO.heading.max, "Add the heading text."), level: z.union([z.literal(2), z.literal(3)]) }),
  z.object({ type: z.literal("paragraph"), text: required(PO.text.max, "Write the paragraph or remove the block.") }),
  z.object({
    type: z.literal("list"),
    style: z.enum(["bullet", "number"]),
    items: z
      .array(required(PO.listItems.length, "Fill in or remove empty points."))
      .min(1, "Add at least one point.")
      .max(PO.listItems.max, `Use at most ${PO.listItems.max} points.`),
  }),
  z.object({
    type: z.literal("table"),
    head: z
      .array(required(PO.table.cell, "Name every column."))
      .min(2, "A table needs at least two columns.")
      .max(PO.table.columns, `Use at most ${PO.table.columns} columns.`),
    rows: z
      .array(z.array(optional(PO.table.cell)).max(PO.table.columns))
      .min(1, "Add at least one row.")
      .max(PO.table.rows, `Use at most ${PO.table.rows} rows.`),
    caption: optional(PO.caption.max),
  }),
  z.object({ type: z.literal("quote"), text: required(PO.text.max, "Add the quote."), cite: optional(120) }),
  z.object({ type: z.literal("image"), src: mediaUrl, alt: text(PL.alt, "a short description"), caption: optional(PO.caption.max) }),
  z.object({ type: z.literal("code"), language: optional(30), code: z.string().min(1, "Add the code.").max(PO.code.max, "That snippet is too long.") }),
  z.object({ type: z.literal("callout"), tone: z.enum(["info", "tip", "warning"]), title: optional(80), text: required(PO.text.max, "Add the callout text.") }),
  z.object({
    type: z.literal("video"),
    url: z.string().trim().min(1, "Add the video link.").max(500).refine((value) => HTTPS.test(value), "Use an https:// link to YouTube or a video file."),
    caption: optional(PO.caption.max),
  }),
  z.object({ type: z.literal("divider") }),
]);

export const postSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .max(PO.slug.max, `Keep it under ${PO.slug.max} characters.`)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and single dashes — like my-first-article."),
    title: text(PO.title, "a title"),
    excerpt: text(PO.excerpt, "an excerpt"),
    topic: text(PO.topic, "a topic"),
    tags: labelList(PO.tags, "tag"),
    author: z.object({ name: text({ min: 2, max: 60 }, "the author's name"), role: optional(60) }),
    cover: mediaImage.nullable(),
    blocks: z.array(postBlockSchema).min(PO.blocks.min, "Add some content.").max(PO.blocks.max, `Use at most ${PO.blocks.max} blocks.`),
    published: z.boolean(),
    publishedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.")
      .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Pick a valid date."),
    featured: z.boolean(),
    seoTitle: optional(PO.seoTitle.max),
    seoDescription: optional(PO.seoDescription.max),
  })
  .superRefine((post, context) => checkBlocks(post.blocks, context)) satisfies z.ZodType<Post>;

/** Rules for a block list that zod's per-block schemas can't express. */
function checkBlocks(blocks: PostBlock[], context: z.RefinementCtx) {
  if (!blocks.some((block) => block.type !== "divider")) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["blocks"], message: "Add some content." });
  }
  blocks.forEach((block, index) => {
    if (block.type !== "table") return;
    if (block.rows.some((row) => row.length !== block.head.length)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["blocks", index, "rows"], message: "Every row needs one cell per column." });
    } else if (block.rows.some((row) => row.every((cell) => !cell))) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["blocks", index, "rows"], message: "Fill in or remove empty rows." });
    }
  });
}

/* ─────────────────────────────── Service pages ────────────────────────────── */

export const SERVICE_PAGE_LIMITS = {
  slug: { max: 80 },
  heading: { min: 10, max: 90 },
  intro: { min: 40, max: 420 },
  related: { max: 6 },
} as const;

const SP = SERVICE_PAGE_LIMITS;
const slugRef = z.string().trim().min(1).max(PO.slug.max);

export const servicePageSchema = z
  .object({
    published: z.boolean(),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .max(SP.slug.max, `Keep it under ${SP.slug.max} characters.`)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and single dashes — like mobile-app-development.")
      .refine((slug) => !(RETIRED_SERVICE_SLUGS as readonly string[]).includes(slug), "That old address redirects to /services. Pick another."),
    heading: text(SP.heading, "a heading"),
    intro: text(SP.intro, "an intro"),
    blocks: z.array(postBlockSchema).min(PO.blocks.min, "Add some content.").max(PO.blocks.max, `Use at most ${PO.blocks.max} blocks.`),
    projects: z.array(slugRef).max(SP.related.max, `Pick at most ${SP.related.max} case studies.`),
    posts: z.array(slugRef).max(SP.related.max, `Pick at most ${SP.related.max} articles.`),
    enquiry: z.enum(serviceOptions.map((option) => option.value) as [string, ...string[]], { errorMap: () => ({ message: "Pick the contact form service." }) }),
    seoTitle: optional(PO.seoTitle.max),
    seoDescription: optional(PO.seoDescription.max),
  })
  .superRefine((page, context) => checkBlocks(page.blocks, context)) satisfies z.ZodType<ServicePage>;

/** Flatten a ZodError to { "path.to.field": firstMessage } — for nested forms. */
export function issueMap(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

/** Flatten a ZodError to { field: firstMessage }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    // tags.2 → tags (one message per field is enough in the UI)
    const field = key.split(".")[0];
    if (!errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/** Result shape every admin server action returns. */
export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; message: string; errors?: Record<string, string> };
