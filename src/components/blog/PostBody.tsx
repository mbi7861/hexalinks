"use client";

import { Fragment, useState, type ReactNode } from "react";
import { ProjectVideo } from "@/components/portfolio/Media";
import { headingIds, type PostBlock } from "@/data/journal";
import { parseVideo } from "@/data/portfolio";
import { cn } from "@/lib/utils";

const SAFE_HREF = /^(https?:\/\/|mailto:|\/(?!\/)|#)/i;

/** **bold**, *italic*, `code` and [links](https://…) inside a line of text. */
export function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-medium text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={index} className="rounded-md bg-brand/[0.08] px-1.5 py-0.5 font-mono text-[0.875em] text-brand-deep">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (!SAFE_HREF.test(href)) return <Fragment key={index}>{label}</Fragment>;
      const external = /^https?:\/\//i.test(href);
      return (
        <a
          key={index}
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="font-medium text-brand-deep underline decoration-brand/30 underline-offset-4 transition-colors hover:decoration-brand"
        >
          {label}
        </a>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={index}>{part.slice(1, -1)}</em>;
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <div className="overflow-hidden rounded-2xl border border-ink/10 bg-[#16181B] text-white shadow-[0_24px_60px_-40px_rgba(22,24,27,0.8)]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-2.5">
        <span className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-white/50">{language || "Code"}</span>
        <button type="button" onClick={copy} className="rounded-full px-3 py-1 text-[0.75rem] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white">
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-5 py-4 font-mono text-[0.875rem] leading-[1.7] text-white/90">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const CALLOUTS = {
  info: { label: "Note", box: "border-brand/25 bg-brand/[0.06]", mark: "bg-brand text-white", icon: "i" },
  tip: { label: "Tip", box: "border-emerald-500/25 bg-emerald-500/[0.07]", mark: "bg-emerald-600 text-white", icon: "✓" },
  warning: { label: "Heads up", box: "border-amber-500/30 bg-amber-500/[0.08]", mark: "bg-amber-500 text-white", icon: "!" },
} as const;

function Block({ block, id, lead }: { block: PostBlock; id?: string; lead: boolean }) {
  switch (block.type) {
    case "heading":
      return block.level === 2 ? (
        <h2 id={id} className="scroll-mt-32 pt-6 text-[clamp(1.5rem,2.6vw,2.125rem)] font-medium leading-[1.15] tracking-[-0.03em] text-ink first:pt-0">
          {inline(block.text)}
        </h2>
      ) : (
        <h3 id={id} className="scroll-mt-32 pt-3 text-[clamp(1.1875rem,1.8vw,1.4375rem)] font-medium leading-[1.25] tracking-[-0.02em] text-ink first:pt-0">
          {inline(block.text)}
        </h3>
      );

    case "paragraph":
      return <p className={cn("whitespace-pre-line text-[1.125rem] leading-[1.8] text-ink-dim", lead && "text-[1.25rem] text-ink")}>{inline(block.text)}</p>;

    case "list": {
      const Tag = block.style === "number" ? "ol" : "ul";
      return (
        <Tag className="space-y-3">
          {block.items.map((item, index) => (
            <li key={index} className="flex gap-3.5 text-[1.125rem] leading-[1.75] text-ink-dim">
              {block.style === "number" ? (
                <span aria-hidden="true" className="min-w-[1.75rem] pt-[0.2em] text-[0.875rem] font-medium tabular-nums text-brand">
                  {String(index + 1).padStart(2, "0")}
                </span>
              ) : (
                <span aria-hidden="true" className="mt-[0.75em] h-1.5 w-1.5 shrink-0 rotate-45 bg-brand" />
              )}
              <span>{inline(item)}</span>
            </li>
          ))}
        </Tag>
      );
    }

    case "table":
      return (
        <figure className="my-4">
          <div className="overflow-x-auto rounded-2xl border border-line bg-white/80">
            <table className="w-full min-w-[32rem] text-left text-[1rem]">
              <thead>
                <tr className="border-b border-line bg-paper-2/70">
                  {block.head.map((cell, index) => (
                    <th key={index} scope="col" className="px-5 py-3 text-eyebrow font-medium uppercase text-ink-faint">
                      {inline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-line last:border-0">
                    {row.map((cell, index) =>
                      index === 0 ? (
                        <th key={index} scope="row" className="min-w-[9rem] px-5 py-3.5 align-top font-medium leading-[1.6] text-ink">
                          {inline(cell)}
                        </th>
                      ) : (
                        <td key={index} className="px-5 py-3.5 align-top leading-[1.6] text-ink-dim">
                          {inline(cell)}
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && <figcaption className="mt-3 text-center text-[0.875rem] text-ink-faint">{block.caption}</figcaption>}
        </figure>
      );

    case "quote":
      return (
        <figure className="relative my-4 border-l-2 border-brand py-2 pl-6 md:pl-8">
          <span aria-hidden="true" className="absolute -top-4 left-5 font-serif text-[4.5rem] leading-none text-brand/15 md:left-7">
            “
          </span>
          <blockquote className="relative text-[clamp(1.25rem,2.2vw,1.625rem)] font-medium leading-[1.45] tracking-[-0.02em] text-ink">{inline(block.text)}</blockquote>
          {block.cite && <figcaption className="mt-4 text-[0.875rem] text-ink-faint">— {block.cite}</figcaption>}
        </figure>
      );

    case "image":
      if (!block.src) return null;
      return (
        <figure className="my-4">
          <div className="overflow-hidden rounded-[1.25rem] border border-line bg-paper-2">
            {/* Article images come from any host at any size, so they render as-is. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={block.src} alt={block.alt} loading="lazy" decoding="async" className="h-auto w-full" />
          </div>
          {block.caption && <figcaption className="mt-3 text-center text-[0.875rem] text-ink-faint">{block.caption}</figcaption>}
        </figure>
      );

    case "code":
      return <CodeBlock language={block.language} code={block.code} />;

    case "callout": {
      const tone = CALLOUTS[block.tone];
      return (
        <aside className={cn("flex gap-4 rounded-2xl border p-5 md:p-6", tone.box)}>
          <span aria-hidden="true" className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-semibold", tone.mark)}>
            {tone.icon}
          </span>
          <div>
            <p className="text-[0.9375rem] font-medium text-ink">{block.title || tone.label}</p>
            <p className="mt-1.5 whitespace-pre-line text-[1rem] leading-[1.7] text-ink-dim">{inline(block.text)}</p>
          </div>
        </aside>
      );
    }

    case "video": {
      const video = parseVideo(block.url);
      if (!video) return null;
      return (
        <figure className="my-4">
          <div className="relative aspect-video overflow-hidden rounded-[1.25rem] border border-line bg-ink">
            {video.kind === "youtube" ? (
              <ProjectVideo url={block.url} title={block.caption || "Video"} />
            ) : (
              <video src={video.src} controls playsInline preload="metadata" className="h-full w-full object-contain" />
            )}
          </div>
          {block.caption && <figcaption className="mt-3 text-center text-[0.875rem] text-ink-faint">{block.caption}</figcaption>}
        </figure>
      );
    }

    case "divider":
      return (
        <div role="separator" className="flex justify-center gap-3 py-4">
          {[0, 1, 2].map((dot) => (
            <span key={dot} aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-brand/40" />
          ))}
        </div>
      );
  }
}

/** An article's body in the site's typography — used on /blog/… and in the admin preview. */
export default function PostBody({ blocks, className }: { blocks: PostBlock[]; className?: string }) {
  const ids = headingIds(blocks);
  return (
    <div className={cn("space-y-6", className)}>
      {blocks.map((block, index) => (
        <Block key={index} block={block} id={ids.get(index)} lead={index === 0 && block.type === "paragraph"} />
      ))}
    </div>
  );
}
