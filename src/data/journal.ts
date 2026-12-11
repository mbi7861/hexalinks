/**
 * The Journal (/blog): articles written in the admin panel (/admin/journal)
 * and stored in MongoDB — see src/lib/server/journal-repo.ts. There are no
 * built-in articles: until something is published the Journal shows an empty
 * state.
 *
 * An article's body is a list of typed blocks rather than one blob of text,
 * so every kind of content (headings, lists, quotes, images, code, callouts,
 * video) renders with the site's own design and validates on save.
 */

import type { MediaImage } from "@/data/portfolio";
import { COMPANY } from "@/data/site";

export const BLOCK_TYPES = ["heading", "paragraph", "list", "table", "quote", "image", "code", "callout", "video", "divider"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export type PostBlock =
  | { type: "heading"; text: string; level: 2 | 3 }
  /** Supports **bold**, *italic*, `code` and [links](https://…). */
  | { type: "paragraph"; text: string }
  | { type: "list"; style: "bullet" | "number"; items: string[] }
  /** A header row, then body rows of the same width; the first column labels each row. Cells take inline marks. */
  | { type: "table"; head: string[]; rows: string[][]; caption: string }
  | { type: "quote"; text: string; cite: string }
  | { type: "image"; src: string; alt: string; caption: string }
  | { type: "code"; language: string; code: string }
  | { type: "callout"; tone: "info" | "tip" | "warning"; title: string; text: string }
  /** A YouTube link or a video file. */
  | { type: "video"; url: string; caption: string }
  | { type: "divider" };

export const BLOCK_LABELS: Record<BlockType, { label: string; hint: string }> = {
  heading: { label: "Heading", hint: "Section title — builds the contents list" },
  paragraph: { label: "Paragraph", hint: "Text with bold, italic, code and links" },
  list: { label: "List", hint: "Bullet or numbered points" },
  table: { label: "Table", hint: "Rows and columns for comparisons" },
  quote: { label: "Quote", hint: "A pull quote with its source" },
  image: { label: "Image", hint: "Picture with a caption" },
  code: { label: "Code", hint: "A code snippet" },
  callout: { label: "Callout", hint: "Tip, note or warning box" },
  video: { label: "Video", hint: "YouTube link or video file" },
  divider: { label: "Divider", hint: "A break between parts" },
};

export function newBlock(type: BlockType): PostBlock {
  switch (type) {
    case "heading":
      return { type, text: "", level: 2 };
    case "paragraph":
      return { type, text: "" };
    case "list":
      return { type, style: "bullet", items: [""] };
    case "table":
      return { type, head: ["", ""], rows: [["", ""]], caption: "" };
    case "quote":
      return { type, text: "", cite: "" };
    case "image":
      return { type, src: "", alt: "", caption: "" };
    case "code":
      return { type, language: "", code: "" };
    case "callout":
      return { type, tone: "tip", title: "", text: "" };
    case "video":
      return { type, url: "", caption: "" };
    case "divider":
      return { type };
  }
}

export interface Post {
  /** URL segment: /blog/<slug>. */
  slug: string;
  title: string;
  /** One or two sentences for cards, the article intro and search results. */
  excerpt: string;
  topic: string;
  tags: string[];
  author: { name: string; role: string };
  /** Optional cover image; without one the site draws generated cover art. */
  cover: MediaImage | null;
  blocks: PostBlock[];
  published: boolean;
  /** "YYYY-MM-DD". A published article with a future date appears on that day. */
  publishedAt: string;
  /** Big card at the top of the Journal. */
  featured: boolean;
  /** Optional overrides for search results and link previews. */
  seoTitle: string;
  seoDescription: string;
}

export const postPath = (slug: string) => `/blog/${slug}`;

/**
 * An article credited to the company rather than a person — any author name
 * containing "Hexalinks" ("Hexalinks", "Hexalinks Team"). Structured
 * data then names the organisation as the author instead of inventing a Person.
 */
export const isCompanyAuthor = (author: Post["author"]) => author.name.toLowerCase().includes(COMPANY.shortName.toLowerCase());

/** Inline marks stripped: [links](…), **bold**, *italic*, `code`. */
export const plain = (text: string) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`_]/g, "");

/** Minutes to read at ~220 words a minute (at least one). */
export function readingMinutes(post: Pick<Post, "blocks" | "excerpt">): number {
  const words = post.blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
        case "paragraph":
          return plain(block.text);
        case "list":
          return block.items.join(" ");
        case "table":
          return [...block.head, ...block.rows.flat(), block.caption].join(" ");
        case "quote":
          return block.text;
        case "callout":
          return `${block.title} ${block.text}`;
        case "code":
          return block.code;
        case "image":
        case "video":
          return block.caption;
        default:
          return "";
      }
    })
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export const today = () => new Date().toISOString().slice(0, 10);

/** Starting values for a new article in the admin panel. */
export const emptyPost = (authorName = ""): Post => ({
  slug: "",
  title: "",
  excerpt: "",
  topic: "",
  tags: [],
  author: { name: authorName, role: "Hexalinks" },
  cover: null,
  blocks: [newBlock("paragraph")],
  published: false,
  publishedAt: today(),
  featured: false,
  seoTitle: "",
  seoDescription: "",
});

/** What cards and lists need — an article without its body. */
export interface PostSummary extends Omit<Post, "blocks" | "published" | "seoTitle" | "seoDescription"> {
  minutes: number;
}

export const toSummary = (post: Post): PostSummary => ({
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  topic: post.topic,
  tags: post.tags,
  author: post.author,
  cover: post.cover,
  publishedAt: post.publishedAt,
  featured: post.featured,
  minutes: readingMinutes(post),
});

/** Anchor ids for heading blocks (by block index), unique within the article. */
export function headingIds(blocks: PostBlock[]): Map<number, string> {
  const ids = new Map<number, string>();
  const used = new Map<string, number>();
  blocks.forEach((block, index) => {
    if (block.type !== "heading") return;
    const base =
      plain(block.text)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "section";
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    ids.set(index, seen ? `${base}-${seen + 1}` : base);
  });
  return ids;
}

/** "| a | b |" → ["a", "b"] */
const tableCells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

/** The "|---|:---:|" line under a Markdown table's header. */
const TABLE_RULE = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/;

/**
 * Turn Markdown-style text (from a doc, Notion or an AI draft) into blocks:
 * # / ## / ### headings, - or 1. lists, | pipe | tables |, > quotes, ``` code
 * fences, --- dividers, ![alt](https://…) images and plain paragraphs.
 */
export function textToBlocks(source: string): PostBlock[] {
  const blocks: PostBlock[] = [];
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];

  const flush = () => {
    const text = paragraph.join(" ").replace(/\s+/g, " ").trim();
    if (text) blocks.push({ type: "paragraph", text });
    paragraph = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();
    const trimmed = line.trim();

    const fence = trimmed.match(/^```\s*([\w+-]*)/);
    if (fence) {
      flush();
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith("```"); i++) code.push(lines[i]);
      if (code.join("").trim()) blocks.push({ type: "code", language: fence[1] ?? "", code: code.join("\n") });
      continue;
    }
    if (!trimmed) {
      flush();
      continue;
    }
    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      flush();
      blocks.push({ type: "heading", level: heading[1].length >= 3 ? 3 : 2, text: heading[2].replace(/#+$/, "").trim() });
      continue;
    }
    if (trimmed.startsWith("|") && TABLE_RULE.test(lines[i + 1]?.trim() ?? "")) {
      flush();
      const head = tableCells(trimmed);
      const rows: string[][] = [];
      for (i += 2; i < lines.length && lines[i].trim().startsWith("|"); i++) {
        const cells = tableCells(lines[i]);
        rows.push(head.map((_, column) => cells[column] ?? ""));
      }
      i--;
      blocks.push({ type: "table", head, rows: rows.length ? rows : [head.map(() => "")], caption: "" });
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flush();
      blocks.push({ type: "divider" });
      continue;
    }
    const image = trimmed.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/);
    if (image) {
      flush();
      blocks.push({ type: "image", src: image[2], alt: image[1], caption: image[3] ?? "" });
      continue;
    }
    if (/^>\s?/.test(trimmed)) {
      flush();
      const quote: string[] = [];
      for (; i < lines.length && /^>\s?/.test(lines[i].trim()); i++) quote.push(lines[i].trim().replace(/^>\s?/, ""));
      i--;
      const cite = quote.length > 1 && /^[—–-]\s*/.test(quote[quote.length - 1]) ? quote.pop()!.replace(/^[—–-]\s*/, "") : "";
      blocks.push({ type: "quote", text: quote.join(" ").trim(), cite });
      continue;
    }
    const bullet = /^[-*+•]\s+/;
    const numbered = /^\d+[.)]\s+/;
    if (bullet.test(trimmed) || numbered.test(trimmed)) {
      flush();
      const style = numbered.test(trimmed) ? "number" : "bullet";
      const pattern = style === "number" ? numbered : bullet;
      const items: string[] = [];
      for (; i < lines.length && pattern.test(lines[i].trim()); i++) items.push(lines[i].trim().replace(pattern, ""));
      i--;
      blocks.push({ type: "list", style, items });
      continue;
    }
    paragraph.push(trimmed);
  }
  flush();
  return blocks;
}

/** "2026-09-13" → "September 13, 2026". */
export const formatPostDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
