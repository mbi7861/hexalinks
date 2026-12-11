import { COMPANY } from "@/data/site";
import { postPath, type Post, type PostBlock } from "@/data/journal";
import { ATTRIBUTION_LABELS, PROJECT_CATEGORY_LABELS, projectPath, type Project } from "@/data/portfolio";
import { absoluteUrl } from "@/lib/seo";

/**
 * Markdown versions of articles and case studies for AI agents: served at
 * `<page>/md` (linked from each page as rel="alternate" type="text/markdown")
 * and joined into /llms-full.txt.
 */

/** Relative links and image paths become absolute — the Markdown is read off-site. */
const absolutise = (text: string) => text.replace(/\]\((\/[^)]*)\)/g, (_, path: string) => `](${absoluteUrl(path)})`);

const cell = (text: string) => absolutise(text).replace(/\|/g, "\\|").replace(/\n/g, " ");

function blockToMarkdown(block: PostBlock): string {
  switch (block.type) {
    case "heading":
      return `${block.level === 3 ? "###" : "##"} ${block.text}`;
    case "paragraph":
      return absolutise(block.text);
    case "list":
      return block.items.map((item, i) => `${block.style === "number" ? `${i + 1}.` : "-"} ${absolutise(item)}`).join("\n");
    case "table": {
      const rows = [block.head, block.head.map(() => "---"), ...block.rows].map((row) => `| ${row.map(cell).join(" | ")} |`);
      return [...rows, ...(block.caption ? ["", `*${block.caption}*`] : [])].join("\n");
    }
    case "quote":
      return [`> ${absolutise(block.text)}`, ...(block.cite ? [">", `> — ${block.cite}`] : [])].join("\n");
    case "image":
      return [`![${block.alt}](${absoluteUrl(block.src)})`, ...(block.caption ? [`*${block.caption}*`] : [])].join("\n");
    case "code":
      return `\`\`\`${block.language}\n${block.code}\n\`\`\``;
    case "callout":
      return `> **${block.title || block.tone}:** ${absolutise(block.text)}`;
    case "video":
      return `[Video${block.caption ? `: ${block.caption}` : ""}](${absoluteUrl(block.url)})`;
    case "divider":
      return "---";
  }
}

export function postToMarkdown(post: Post & { modifiedAt?: string }): string {
  const meta = [
    `- URL: ${absoluteUrl(postPath(post.slug))}`,
    `- Author: ${post.author.name}${post.author.role ? `, ${post.author.role}` : ""}`,
    `- Published: ${post.publishedAt}`,
    ...(post.modifiedAt && post.modifiedAt !== post.publishedAt ? [`- Updated: ${post.modifiedAt}`] : []),
    `- Topic: ${post.topic}`,
    ...(post.tags.length ? [`- Tags: ${post.tags.join(", ")}`] : []),
  ];
  return [`# ${post.title}`, `> ${post.excerpt}`, meta.join("\n"), ...post.blocks.map(blockToMarkdown)].join("\n\n") + "\n";
}

const steps = (items: { title: string; body: string }[]) =>
  items.filter((step) => step.title || step.body).map((step) => `- **${step.title}**: ${step.body}`).join("\n");

export function projectToMarkdown(project: Project): string {
  const sections: [string, string][] = [
    ["Challenge", project.challenge],
    ["Solution", project.solution],
    ["Deliverables", project.deliverables],
    ["Process", steps(project.process)],
    [project.featuresTitle || "Features", steps(project.features)],
    ...(project.showcase ? ([[project.showcase.title, project.showcase.body]] as [string, string][]) : []),
  ];
  const attribution =
    project.attribution === "team"
      ? `Team experience: delivered by ${COMPANY.shortName} team members before or independently of ${COMPANY.name}. Not a ${COMPANY.shortName} client project.`
      : ATTRIBUTION_LABELS[project.attribution];
  const meta = [
    `- URL: ${absoluteUrl(projectPath(project.slug))}`,
    `- Type: ${PROJECT_CATEGORY_LABELS[project.category]}`,
    `- Year: ${project.year}`,
    `- Attribution: ${attribution}`,
  ];
  const quote = project.testimonial
    ? [`> ${project.testimonial.quote}\n>\n> — ${[project.testimonial.name, project.testimonial.role].filter(Boolean).join(", ")}`]
    : [];
  return (
    [
      `# ${project.title}${project.tagline ? `: ${project.tagline}` : ""}`,
      `> ${project.summary}`,
      meta.join("\n"),
      ...(project.headline ? [project.headline] : []),
      ...sections.filter(([, body]) => body.trim()).map(([title, body]) => `## ${title}\n\n${absolutise(body)}`),
      ...quote,
    ].join("\n\n") + "\n"
  );
}

/** Response for a `<page>/md` route: never indexed on its own, canonical points at the HTML page. */
export function markdownResponse(markdown: string, htmlPath: string): Response {
  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
      Link: `<${absoluteUrl(htmlPath)}>; rel="canonical"`,
    },
  });
}
