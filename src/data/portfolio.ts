/**
 * Portfolio case studies — the Work tab (/projects), the home "Selected work"
 * section and the case-study pages at /portfolio/[slug].
 *
 * The projects themselves live in MongoDB, managed at /admin/projects — see
 * src/lib/server/projects-repo.ts. This file holds only the shape, labels and
 * helpers.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ATTRIBUTION — `attribution` must stay honest:
 *   "team"    → built by people now on the Hexalinks team, before or
 *               independently of Hexalinks. Labelled "Team experience".
 *   "company" → delivered under a Hexalinks engagement, with the client's
 *               agreement to be named.
 * Don't promote a project to "company" without a source.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const PROJECT_CATEGORIES = ["mobile", "web", "ai"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_CATEGORY_LABELS: Record<ProjectCategory, string> = {
  mobile: "Mobile app",
  web: "Web platform",
  ai: "AI product",
};

/** One-word names for big typographic lists (the Work page range). */
export const PROJECT_CATEGORY_SHORT: Record<ProjectCategory, string> = {
  mobile: "Mobile",
  web: "Web",
  ai: "AI",
};

export type ProjectAttribution = "team" | "company";

export const ATTRIBUTION_LABELS: Record<ProjectAttribution, string> = {
  team: "Team experience",
  company: "Hexalinks project",
};

export interface MediaImage {
  src: string;
  alt: string;
}

export interface ProjectStep {
  title: string;
  body: string;
}

export interface ProjectShowcase {
  title: string;
  body: string;
  /** How the video is framed: a phone (portrait) or a wide screen. */
  orientation: "portrait" | "landscape";
}

export interface ProjectTestimonial {
  quote: string;
  name: string;
  role: string;
  /** Headshot URL, or "". */
  photo: string;
}

export interface Project {
  /** URL segment: /portfolio/<slug>. */
  slug: string;
  title: string;
  /** Short label under the title, e.g. "White-Label Digital Health Platform". */
  tagline: string;
  /** One or two sentences for cards and search results. */
  summary: string;
  category: ProjectCategory;
  attribution: ProjectAttribution;
  year: string;
  published: boolean;
  /** Large card on the home page. */
  featured: boolean;
  /** Day of the last editor save ("2026-09-30"); set on public reads only, for the sitemap lastmod. */
  editedAt?: string;
  cover: MediaImage;

  /* Case study */
  /** The statement at the top of the case study. */
  headline: string;
  heroImage: MediaImage;
  /** A video file (.mp4/.webm) or a YouTube link, or "". */
  video: string;
  challenge: string;
  solution: string;
  deliverables: string;
  process: ProjectStep[];
  featuresTitle: string;
  features: ProjectStep[];
  /** Screenshots — shown in phone frames for mobile apps, browser frames otherwise. */
  screens: MediaImage[];
  /** Text beside the video; null hides the block. */
  showcase: ProjectShowcase | null;
  testimonial: ProjectTestimonial | null;
}

export const BUILD_STEPS = ["Discover & Define", "Design & Prototype", "Develop & Build", "Deploy & Support"] as const;

/* ───────────────────────────────── Helpers ───────────────────────────────── */

export type ProjectVideo = { kind: "youtube"; id: string } | { kind: "file"; src: string };

/** "https://youtu.be/ID", "…/watch?v=ID", "…/embed/ID" → YouTube; anything else → a video file. */
export function parseVideo(url: string): ProjectVideo | null {
  const value = url.trim();
  if (!value) return null;
  const youtube = value.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
  if (youtube) return { kind: "youtube", id: youtube[1] };
  return { kind: "file", src: value };
}

export const projectPath = (slug: string) => `/portfolio/${slug}`;

/** The /services panel (offering title, slugified) each kind of project belongs to. */
export const CATEGORY_SERVICE_ANCHOR: Record<ProjectCategory, string> = {
  mobile: "mobile-applications",
  web: "web-development",
  ai: "ai-automation",
};

/** Starting values for a new project in the admin panel. */
export const emptyProject = (): Project => ({
  slug: "",
  title: "",
  tagline: "",
  summary: "",
  category: "mobile",
  attribution: "team",
  year: String(new Date().getFullYear()),
  published: false,
  featured: false,
  cover: { src: "", alt: "" },
  headline: "",
  heroImage: { src: "", alt: "" },
  video: "",
  challenge: "",
  solution: "",
  deliverables: "",
  process: BUILD_STEPS.map((title) => ({ title, body: "" })),
  featuresTitle: "",
  features: [{ title: "", body: "" }],
  screens: [],
  showcase: null,
  testimonial: null,
});

