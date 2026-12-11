"use client";

import Image from "next/image";
import { Fragment, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { FieldError } from "../sections/EditorKit";
import { moveItem } from "../sections/useSectionEditor";
import { BLOCK_LABELS, BLOCK_TYPES, newBlock, textToBlocks, type BlockType, type PostBlock } from "@/data/journal";
import { parseVideo } from "@/data/portfolio";
import { POST_LIMITS as L } from "@/lib/validation/admin";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const ICONS: Record<BlockType, string> = {
  heading: "M6 4v16M18 4v16M6 12h12",
  paragraph: "M4 6h16M4 12h16M4 18h11",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  table: "M4 5h16v14H4zM4 10h16M4 15h16M10 5v14",
  quote: "M7 7h4v4c0 3-1.5 5-4 6M14 7h4v4c0 3-1.5 5-4 6",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01",
  code: "m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14",
  callout: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM12 8h.01M11 12h1v5h1",
  video: "M4 6h12v12H4zM16 10l5-3v10l-5-3",
  divider: "M4 12h16",
};

function Glyph({ type, className }: { type: BlockType; className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={ICONS[type]} />
    </svg>
  );
}

/* ─────────────────────────────── Text inputs ─────────────────────────────── */

type Format = "bold" | "italic" | "code" | "link";

/** Wrap the selection in Markdown-style marks and keep it selected. */
function applyFormat(element: HTMLTextAreaElement | HTMLInputElement, format: Format, setValue: (value: string) => void) {
  const { value } = element;
  const start = element.selectionStart ?? value.length;
  const end = element.selectionEnd ?? value.length;
  const selected = value.slice(start, end);
  let before = "";
  let after = "";
  let inner = selected;

  if (format === "link") {
    const href = window.prompt("Link address — https://… or a page like /contact");
    if (!href) return;
    before = "[";
    inner = selected || "link text";
    after = `](${href.trim()})`;
  } else {
    const mark = format === "bold" ? "**" : format === "italic" ? "*" : "`";
    // Toggle off when the selection is already wrapped.
    if (value.slice(start - mark.length, start) === mark && value.slice(end, end + mark.length) === mark) {
      setValue(value.slice(0, start - mark.length) + selected + value.slice(end + mark.length));
      requestAnimationFrame(() => element.setSelectionRange(start - mark.length, end - mark.length));
      return;
    }
    before = mark;
    after = mark;
    inner = selected || (format === "code" ? "code" : "text");
  }

  setValue(value.slice(0, start) + before + inner + after + value.slice(end));
  requestAnimationFrame(() => {
    element.focus();
    element.setSelectionRange(start + before.length, start + before.length + inner.length);
  });
}

function formatShortcut(event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>, setValue: (value: string) => void) {
  if (!(event.metaKey || event.ctrlKey)) return;
  const key = event.key.toLowerCase();
  const format: Format | null = key === "b" ? "bold" : key === "i" ? "italic" : key === "k" ? "link" : key === "e" ? "code" : null;
  if (!format) return;
  event.preventDefault();
  applyFormat(event.currentTarget, format, setValue);
}

/** A borderless textarea that grows with its content. */
function AutoTextarea({
  value,
  onChange,
  onBlur,
  placeholder,
  className,
  formatting = true,
  label,
  mono = false,
  textareaRef,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder: string;
  className?: string;
  formatting?: boolean;
  label: string;
  mono?: boolean;
  textareaRef?: React.MutableRefObject<HTMLTextAreaElement | null>;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={(node) => {
        ref.current = node;
        if (textareaRef) textareaRef.current = node;
      }}
      aria-label={label}
      rows={1}
      value={value}
      placeholder={placeholder}
      spellCheck={!mono}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      onKeyDown={(event) => {
        if (formatting) formatShortcut(event, onChange);
        if (mono && event.key === "Tab" && !event.shiftKey) {
          event.preventDefault();
          const node = event.currentTarget;
          const start = node.selectionStart;
          onChange(`${node.value.slice(0, start)}  ${node.value.slice(node.selectionEnd)}`);
          requestAnimationFrame(() => node.setSelectionRange(start + 2, start + 2));
        }
      }}
      className={cn(
        "block w-full resize-none overflow-hidden bg-transparent text-ink placeholder:text-ink-faint/80 focus:outline-none",
        mono ? "font-mono text-[0.875rem] leading-[1.7]" : "text-[1rem] leading-[1.75]",
        className
      )}
    />
  );
}

function BareInput({
  value,
  onChange,
  onBlur,
  placeholder,
  label,
  className,
  maxLength,
  formatting = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder: string;
  label: string;
  className?: string;
  maxLength?: number;
  formatting?: boolean;
}) {
  return (
    <input
      aria-label={label}
      value={value}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      onKeyDown={(event) => formatting && formatShortcut(event, onChange)}
      className={cn("block w-full bg-transparent text-ink placeholder:text-ink-faint/80 focus:outline-none", className)}
    />
  );
}

function FormatBar({ target, onChange }: { target: React.MutableRefObject<HTMLTextAreaElement | null>; onChange: (value: string) => void }) {
  const buttons: { format: Format; label: string; shortcut: string; content: ReactNode }[] = [
    { format: "bold", label: "Bold", shortcut: "⌘B", content: <span className="font-bold">B</span> },
    { format: "italic", label: "Italic", shortcut: "⌘I", content: <span className="font-serif italic">I</span> },
    { format: "code", label: "Inline code", shortcut: "⌘E", content: <span className="font-mono text-[0.75rem]">{"</>"}</span> },
    { format: "link", label: "Link", shortcut: "⌘K", content: <span className="text-[0.75rem]">Link</span> },
  ];
  return (
    <div className="flex items-center gap-0.5">
      {buttons.map((button) => (
        <button
          key={button.format}
          type="button"
          title={`${button.label} (${button.shortcut})`}
          aria-label={button.label}
          // Keep the textarea's selection when clicking.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => target.current && applyFormat(target.current, button.format, onChange)}
          className="flex h-7 min-w-[1.75rem] items-center justify-center rounded-md px-1.5 text-[0.8125rem] text-ink-dim transition-colors hover:bg-ink/[0.06] hover:text-ink"
        >
          {button.content}
        </button>
      ))}
    </div>
  );
}

function Toggle<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-lg bg-ink/[0.05] p-0.5">
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-md px-2 py-1 text-[0.75rem] font-medium transition-colors",
            option.value === value ? "bg-white text-ink shadow-[0_1px_3px_rgba(36,36,36,0.12)]" : "text-ink-dim hover:text-ink"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const previewable = (src: string) => /^https:\/\/[^\s]+$/.test(src) || /^\/(?!\/)/.test(src);

/* ─────────────────────────────── Block palette ───────────────────────────── */

function Palette({ onPick, compact = false }: { onPick: (type: BlockType) => void; compact?: boolean }) {
  return (
    <div className={cn("grid gap-2", compact ? "grid-cols-3 sm:grid-cols-5 lg:grid-cols-10" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5")}>
      {BLOCK_TYPES.map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => onPick(type)}
          title={BLOCK_LABELS[type].hint}
          className={cn(
            "group flex items-center gap-2.5 rounded-xl border border-line bg-white/85 text-left transition-all duration-300 ease-out-expo hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_12px_28px_-18px_rgba(181,18,27,0.6)]",
            compact ? "flex-col justify-center gap-1.5 px-2 py-2.5 text-center" : "px-3 py-2.5"
          )}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand/[0.08] text-brand-deep transition-colors group-hover:bg-brand-deep group-hover:text-white">
            <Glyph type={type} />
          </span>
          <span className="min-w-0">
            <span className="block text-[0.8125rem] font-medium text-ink">{BLOCK_LABELS[type].label}</span>
            {!compact && <span className="block truncate text-[0.6875rem] text-ink-faint">{BLOCK_LABELS[type].hint}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

function Inserter({ onPick }: { onPick: (type: BlockType) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="group/insert relative py-1.5">
      {open ? (
        <div className="rounded-2xl border border-dashed border-brand/40 bg-white/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[0.75rem] font-medium text-ink-dim">Insert a block here</p>
            <button type="button" onClick={() => setOpen(false)} className="rounded-md px-2 py-0.5 text-[0.75rem] text-ink-faint hover:bg-ink/[0.06] hover:text-ink">
              Cancel
            </button>
          </div>
          <Palette
            compact
            onPick={(type) => {
              onPick(type);
              setOpen(false);
            }}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Insert a block here"
          className="flex w-full items-center gap-3 opacity-0 transition-opacity duration-200 focus-visible:opacity-100 group-hover/insert:opacity-100"
        >
          <span className="h-px flex-1 bg-brand/30" />
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-brand/40 bg-white text-[0.875rem] leading-none text-brand-deep">+</span>
          <span className="h-px flex-1 bg-brand/30" />
        </button>
      )}
    </div>
  );
}

/* ───────────────────────────────── One block ─────────────────────────────── */

function IconButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-md text-[0.8125rem] text-ink-dim transition-colors disabled:pointer-events-none disabled:opacity-30",
        danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-ink/[0.06] hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

function BlockCard({
  block,
  index,
  count,
  animateIn,
  errorFor,
  touch,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
}: {
  block: PostBlock;
  index: number;
  count: number;
  animateIn: boolean;
  errorFor: (path: string) => string | undefined;
  touch: (path: string) => void;
  onChange: (block: PostBlock) => void;
  onMove: (to: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  const path = `blocks.${index}`;
  const errors = Object.fromEntries(["text", "items", "head", "rows", "src", "alt", "code", "url", "caption", "cite", "title", ""].map((key) => [key, errorFor(key ? `${path}.${key}` : path)]));
  const itemError =
    block.type === "list"
      ? block.items.map((_, i) => errorFor(`${path}.items.${i}`)).find(Boolean)
      : block.type === "table"
        ? [...block.head.map((_, c) => errorFor(`${path}.head.${c}`)), ...block.rows.flatMap((cells, r) => cells.map((_, c) => errorFor(`${path}.rows.${r}.${c}`)))].find(Boolean)
        : undefined;
  const hasError = Object.values(errors).some(Boolean) || Boolean(itemError);

  useLayoutEffect(() => {
    if (animateIn && ref.current && !prefersReducedMotion()) {
      gsap.fromTo(ref.current, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "nx.expo" });
      ref.current.querySelector<HTMLElement>("textarea, input")?.focus({ preventScroll: true });
    }
    // Only when the block first mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = <B extends PostBlock>(next: Partial<B>) => onChange({ ...block, ...next } as PostBlock);
  const name = `${BLOCK_LABELS[block.type].label.toLowerCase()} ${index + 1}`;

  return (
    <div
      ref={ref}
      className={cn(
        "group/block rounded-2xl border bg-white/90 transition-colors duration-300 focus-within:border-brand/40 focus-within:shadow-[0_16px_40px_-28px_rgba(181,18,27,0.55)]",
        hasError ? "border-danger/50" : "border-line hover:border-line-strong"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-md bg-brand/[0.07] px-2 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-brand-deep">
            <Glyph type={block.type} className="h-3.5 w-3.5" />
            {BLOCK_LABELS[block.type].label}
          </span>
          {block.type === "heading" && (
            <Toggle
              label="Heading size"
              value={block.level}
              options={[
                { value: 2, label: "Section" },
                { value: 3, label: "Sub" },
              ]}
              onChange={(level) => set({ level })}
            />
          )}
          {block.type === "list" && (
            <Toggle
              label="List style"
              value={block.style}
              options={[
                { value: "bullet", label: "• Bullets" },
                { value: "number", label: "1. Numbers" },
              ]}
              onChange={(style) => set({ style })}
            />
          )}
          {block.type === "callout" && (
            <Toggle
              label="Callout type"
              value={block.tone}
              options={[
                { value: "tip", label: "Tip" },
                { value: "info", label: "Note" },
                { value: "warning", label: "Warning" },
              ]}
              onChange={(tone) => set({ tone })}
            />
          )}
          {(block.type === "paragraph" || block.type === "callout" || block.type === "quote") && <FormatBar target={textRef} onChange={(text) => set({ text })} />}
        </div>
        <div className="flex items-center gap-0.5 opacity-60 transition-opacity group-focus-within/block:opacity-100 group-hover/block:opacity-100">
          <IconButton label={`Move ${name} up`} onClick={() => onMove(index - 1)} disabled={index === 0}>
            ↑
          </IconButton>
          <IconButton label={`Move ${name} down`} onClick={() => onMove(index + 1)} disabled={index === count - 1}>
            ↓
          </IconButton>
          <IconButton label={`Duplicate ${name}`} onClick={onDuplicate} disabled={count >= L.blocks.max}>
            ⧉
          </IconButton>
          <IconButton label={`Remove ${name}`} onClick={onRemove} disabled={count <= 1} danger>
            ✕
          </IconButton>
        </div>
      </div>

      <div className="space-y-3 px-4 py-3.5">
        {block.type === "heading" && (
          <BareInput
            label="Heading text"
            value={block.text}
            maxLength={L.heading.max}
            placeholder={block.level === 2 ? "Section heading" : "Sub-heading"}
            onChange={(text) => set({ text })}
            onBlur={() => touch(`${path}.text`)}
            formatting
            className={cn("font-medium tracking-[-0.025em]", block.level === 2 ? "text-[1.5rem]" : "text-[1.1875rem]")}
          />
        )}

        {block.type === "paragraph" && (
          <AutoTextarea label="Paragraph" textareaRef={textRef} value={block.text} placeholder="Write something… select text for bold, italic, code or a link." onChange={(text) => set({ text })} onBlur={() => touch(`${path}.text`)} />
        )}

        {block.type === "list" && (
          <ol className="space-y-1.5">
            {block.items.map((item, i) => (
              <li key={i} className="flex items-center gap-3">
                {block.style === "number" ? (
                  <span className="w-6 text-right text-[0.8125rem] font-medium tabular-nums text-brand">{i + 1}.</span>
                ) : (
                  <span aria-hidden="true" className="ml-4 h-1.5 w-1.5 shrink-0 rotate-45 bg-brand" />
                )}
                <input
                  aria-label={`Point ${i + 1}`}
                  value={item}
                  maxLength={L.listItems.length}
                  placeholder="A point…"
                  onChange={(event) => set({ items: block.items.map((value, j) => (j === i ? event.target.value : value)) })}
                  onBlur={() => touch(`${path}.items.${i}`)}
                  onKeyDown={(event) => {
                    formatShortcut(event, (value) => set({ items: block.items.map((current, j) => (j === i ? value : current)) }));
                    const list = event.currentTarget.closest("ol");
                    if (event.key === "Enter") {
                      event.preventDefault();
                      if (block.items.length >= L.listItems.max) return;
                      set({ items: [...block.items.slice(0, i + 1), "", ...block.items.slice(i + 1)] });
                      requestAnimationFrame(() => list?.querySelectorAll("input")[i + 1]?.focus());
                    } else if (event.key === "Backspace" && item === "" && block.items.length > 1) {
                      event.preventDefault();
                      set({ items: block.items.filter((_, j) => j !== i) });
                      requestAnimationFrame(() => list?.querySelectorAll("input")[Math.max(0, i - 1)]?.focus());
                    }
                  }}
                  className="block w-full bg-transparent py-1 text-[1rem] text-ink placeholder:text-ink-faint/80 focus:outline-none"
                />
                {block.items.length > 1 && (
                  <IconButton label={`Remove point ${i + 1}`} onClick={() => set({ items: block.items.filter((_, j) => j !== i) })} danger>
                    ✕
                  </IconButton>
                )}
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => set({ items: [...block.items, ""] })}
                disabled={block.items.length >= L.listItems.max}
                className="ml-9 rounded-md px-2 py-1 text-[0.8125rem] font-medium text-brand-deep hover:bg-brand/10 disabled:text-ink-faint"
              >
                + Add point <span className="font-normal text-ink-faint">(or press Enter)</span>
              </button>
            </li>
          </ol>
        )}

        {block.type === "table" && <TableFields block={block} set={set} touch={(key) => touch(`${path}.${key}`)} />}

        {block.type === "quote" && (
          <div className="border-l-2 border-brand pl-4">
            <AutoTextarea label="Quote" textareaRef={textRef} value={block.text} placeholder="The quote…" onChange={(text) => set({ text })} onBlur={() => touch(`${path}.text`)} className="text-[1.125rem] font-medium tracking-[-0.01em]" />
            <BareInput label="Who said it" value={block.cite} maxLength={120} placeholder="— Who said it (optional)" onChange={(cite) => set({ cite })} className="mt-2 text-[0.875rem] text-ink-dim" />
          </div>
        )}

        {block.type === "image" && (
          <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-dashed border-line-strong bg-paper-2">
              {previewable(block.src) ? (
                <Image src={block.src} alt="" fill unoptimized sizes="144px" className="object-cover" />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-ink-faint">
                  <Glyph type="image" className="h-6 w-6" />
                </span>
              )}
            </div>
            <div className="space-y-2.5">
              {[
                { key: "src", label: "Image link", placeholder: "https://… link to the image", value: block.src, trim: true },
                { key: "alt", label: "Description (alt text)", placeholder: "What the image shows — for screen readers and Google", value: block.alt },
                { key: "caption", label: "Caption", placeholder: "Caption under the image (optional)", value: block.caption },
              ].map((field) => (
                <label key={field.key} className="block rounded-lg border border-line bg-white px-3 py-1.5 focus-within:border-brand-soft">
                  <span className="block text-[0.6875rem] text-ink-dim">{field.label}</span>
                  <BareInput
                    label={field.label}
                    value={field.value}
                    placeholder={field.placeholder}
                    onChange={(value) => set({ [field.key]: field.trim ? value.trim() : value })}
                    onBlur={() => touch(`${path}.${field.key}`)}
                    className="text-[0.875rem]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {block.type === "code" && (
          <div className="overflow-hidden rounded-xl bg-[#16181B]">
            <BareInput
              label="Language"
              value={block.language}
              maxLength={30}
              placeholder="Language (e.g. ts, bash)"
              onChange={(language) => set({ language })}
              className="border-b border-white/10 px-4 py-2 font-mono text-[0.75rem] uppercase tracking-[0.1em] !text-white/60 placeholder:!text-white/30"
            />
            <AutoTextarea label="Code" mono formatting={false} value={block.code} placeholder="Paste or type code…" onChange={(code) => set({ code })} onBlur={() => touch(`${path}.code`)} className="min-h-[5rem] px-4 py-3 !text-white/90 placeholder:!text-white/30" />
          </div>
        )}

        {block.type === "callout" && (
          <div className={cn("rounded-xl border p-3.5", block.tone === "tip" ? "border-emerald-500/25 bg-emerald-500/[0.06]" : block.tone === "warning" ? "border-amber-500/30 bg-amber-500/[0.07]" : "border-brand/25 bg-brand/[0.05]")}>
            <BareInput label="Callout title" value={block.title} maxLength={80} placeholder={`Title (optional — defaults to “${block.tone === "tip" ? "Tip" : block.tone === "warning" ? "Heads up" : "Note"}”)`} onChange={(title) => set({ title })} className="text-[0.9375rem] font-medium" />
            <AutoTextarea label="Callout text" textareaRef={textRef} value={block.text} placeholder="What the reader should know…" onChange={(text) => set({ text })} onBlur={() => touch(`${path}.text`)} className="mt-1 text-[0.9375rem]" />
          </div>
        )}

        {block.type === "video" && <VideoFields block={block} set={set} touch={() => touch(`${path}.url`)} />}

        {block.type === "divider" && (
          <div className="flex justify-center gap-3 py-2" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="h-1.5 w-1.5 rotate-45 bg-brand/40" />
            ))}
          </div>
        )}

        {Object.values(errors).filter(Boolean).slice(0, 1).map((message) => (
          <FieldError key={message} message={message} />
        ))}
        {!Object.values(errors).some(Boolean) && <FieldError message={itemError} />}
      </div>
    </div>
  );
}

type TableBlock = Extract<PostBlock, { type: "table" }>;

/** A small spreadsheet: header row, body rows, add or remove rows and columns. */
function TableFields({ block, set, touch }: { block: TableBlock; set: (next: Partial<TableBlock>) => void; touch: (key: string) => void }) {
  const columns = block.head.length;
  const setHead = (column: number, value: string) => set({ head: block.head.map((cell, c) => (c === column ? value : cell)) });
  const setCell = (row: number, column: number, value: string) =>
    set({ rows: block.rows.map((cells, r) => (r === row ? cells.map((cell, c) => (c === column ? value : cell)) : cells)) });
  const cellClass = "block w-full min-w-[8rem] bg-transparent px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint/80 focus:outline-none";
  const actionClass = "rounded-md px-2 py-1 text-[0.8125rem] font-medium text-brand-deep hover:bg-brand/10 disabled:text-ink-faint";

  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-paper-2/70">
              {block.head.map((cell, c) => (
                <th key={c} scope="col" className="border-r border-line/70 p-0 align-middle font-medium">
                  <div className="flex items-center pr-1">
                    <input
                      aria-label={`Column ${c + 1} heading`}
                      value={cell}
                      maxLength={L.table.cell}
                      placeholder={`Column ${c + 1}`}
                      onChange={(event) => setHead(c, event.target.value)}
                      onBlur={() => touch(`head.${c}`)}
                      className={cn(cellClass, "font-medium")}
                    />
                    {columns > 2 && (
                      <IconButton label={`Remove column ${c + 1}`} onClick={() => set({ head: block.head.filter((_, i) => i !== c), rows: block.rows.map((cells) => cells.filter((_, i) => i !== c)) })} danger>
                        ✕
                      </IconButton>
                    )}
                  </div>
                </th>
              ))}
              <th className="w-9 p-0">
                <span className="sr-only">Row actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {block.rows.map((cells, r) => (
              <tr key={r} className="border-b border-line/70 last:border-b-0">
                {cells.map((cell, c) => (
                  <td key={c} className="border-r border-line/70 p-0 align-top">
                    <input
                      aria-label={`Row ${r + 1}, ${block.head[c] || `column ${c + 1}`}`}
                      value={cell}
                      maxLength={L.table.cell}
                      placeholder={c === 0 ? "Row label" : "…"}
                      onChange={(event) => setCell(r, c, event.target.value)}
                      onBlur={() => touch(`rows.${r}.${c}`)}
                      onKeyDown={(event) => formatShortcut(event, (value) => setCell(r, c, value))}
                      className={cn(cellClass, c === 0 && "font-medium")}
                    />
                  </td>
                ))}
                <td className="w-9 p-0 align-middle">
                  {block.rows.length > 1 && (
                    <IconButton label={`Remove row ${r + 1}`} onClick={() => set({ rows: block.rows.filter((_, i) => i !== r) })} danger>
                      ✕
                    </IconButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-1">
        <button type="button" onClick={() => set({ rows: [...block.rows, block.head.map(() => "")] })} disabled={block.rows.length >= L.table.rows} className={actionClass}>
          + Add row
        </button>
        <button type="button" onClick={() => set({ head: [...block.head, ""], rows: block.rows.map((cells) => [...cells, ""]) })} disabled={columns >= L.table.columns} className={actionClass}>
          + Add column
        </button>
      </div>
      <label className="block rounded-lg border border-line bg-white px-3 py-1.5 focus-within:border-brand-soft">
        <span className="block text-[0.6875rem] text-ink-dim">Caption</span>
        <BareInput label="Table caption" value={block.caption} maxLength={L.caption.max} placeholder="Caption under the table (optional)" onChange={(caption) => set({ caption })} className="text-[0.875rem]" />
      </label>
    </div>
  );
}

function VideoFields({ block, set, touch }: { block: Extract<PostBlock, { type: "video" }>; set: (next: Partial<Extract<PostBlock, { type: "video" }>>) => void; touch: () => void }) {
  const video = parseVideo(block.url);
  return (
    <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <div className="relative aspect-video overflow-hidden rounded-xl border border-dashed border-line-strong bg-ink/90">
        {video?.kind === "youtube" ? (
          <Image src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" fill unoptimized sizes="144px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-white/50">
            <Glyph type="video" className="h-6 w-6" />
          </span>
        )}
      </div>
      <div className="space-y-2.5">
        <label className="block rounded-lg border border-line bg-white px-3 py-1.5 focus-within:border-brand-soft">
          <span className="block text-[0.6875rem] text-ink-dim">Video link {video && <span className="text-emerald-600">· {video.kind === "youtube" ? `YouTube video ${video.id}` : "Video file"}</span>}</span>
          <BareInput label="Video link" value={block.url} placeholder="https://youtu.be/… or a link to an .mp4" onChange={(url) => set({ url: url.trim() })} onBlur={touch} className="text-[0.875rem]" />
        </label>
        <label className="block rounded-lg border border-line bg-white px-3 py-1.5 focus-within:border-brand-soft">
          <span className="block text-[0.6875rem] text-ink-dim">Caption</span>
          <BareInput label="Caption" value={block.caption} maxLength={L.caption.max} placeholder="Caption under the video (optional)" onChange={(caption) => set({ caption })} className="text-[0.875rem]" />
        </label>
      </div>
    </div>
  );
}

/* ───────────────────────────────── Import ────────────────────────────────── */

export function ImportText({ onImport, onClose, hasContent }: { onImport: (blocks: PostBlock[], mode: "replace" | "append") => void; onClose: () => void; hasContent: boolean }) {
  const [text, setText] = useState("");
  const blocks = textToBlocks(text);
  const summary = BLOCK_TYPES.map((type) => [type, blocks.filter((block) => block.type === type).length] as const)
    .filter(([, count]) => count > 0)
    .map(([type, count]) => `${count} ${BLOCK_LABELS[type].label.toLowerCase()}${count === 1 ? "" : "s"}`)
    .join(" · ");

  return (
    <div className="rounded-2xl border border-brand/30 bg-white/80 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.9375rem] font-medium text-ink">Paste a draft</p>
          <p className="mt-0.5 text-[0.8125rem] text-ink-dim">
            From a doc, Notion or an AI draft. Lines starting with <code className="font-mono">#</code> or <code className="font-mono">##</code> become headings, <code className="font-mono">-</code> or <code className="font-mono">1.</code> become lists,{" "}
            <code className="font-mono">| a | b |</code> rows tables, <code className="font-mono">&gt;</code> quotes, <code className="font-mono">```</code> code and <code className="font-mono">---</code> dividers.
          </p>
        </div>
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-[0.8125rem] text-ink-faint hover:bg-ink/[0.06] hover:text-ink">
          Close
        </button>
      </div>
      <textarea
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={10}
        placeholder={"## Why it matters\n\nA paragraph…\n\n- First point\n- Second point"}
        className="mt-3 block w-full resize-y rounded-xl border border-line bg-white px-4 py-3 font-mono text-[0.8125rem] leading-[1.6] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.8125rem] text-ink-dim">{blocks.length ? `Becomes ${summary}` : "Nothing to import yet."}</p>
        <div className="flex gap-2">
          {hasContent && (
            <button type="button" disabled={!blocks.length} onClick={() => onImport(blocks, "append")} className="rounded-full border border-line-strong bg-white px-4 py-2 text-[0.8125rem] font-medium text-ink transition-colors hover:border-ink/40 disabled:opacity-40">
              Add to the end
            </button>
          )}
          <button
            type="button"
            disabled={!blocks.length}
            onClick={() => onImport(blocks, "replace")}
            className="rounded-full bg-brand-deep px-4 py-2 text-[0.8125rem] font-medium text-white shadow-[0_10px_30px_-12px_rgba(181,18,27,0.7)] transition-colors hover:bg-brand disabled:opacity-40"
          >
            {hasContent ? "Replace the content" : "Import"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────── The editor ──────────────────────────────── */

let keySeed = 0;
const nextKey = () => `block-${++keySeed}`;

/**
 * The article body as a stack of blocks: insert anywhere, reorder, duplicate,
 * remove. Paragraph-like blocks take **bold**, *italic*, `code` and links via
 * the toolbar or ⌘B / ⌘I / ⌘E / ⌘K.
 */
export default function BlockEditor({
  blocks,
  onChange,
  errorFor,
  touch,
  animateIn,
}: {
  blocks: PostBlock[];
  onChange: (update: (blocks: PostBlock[]) => PostBlock[]) => void;
  errorFor: (path: string) => string | undefined;
  touch: (path: string) => void;
  animateIn: boolean;
}) {
  // Stable keys so blocks keep their identity (and focus) when moved.
  const keys = useRef<string[]>([]);
  if (keys.current.length !== blocks.length) {
    while (keys.current.length < blocks.length) keys.current.push(nextKey());
    keys.current.length = blocks.length;
  }

  const full = blocks.length >= L.blocks.max;

  const insert = (at: number, block: PostBlock) => {
    if (full) return;
    keys.current.splice(at, 0, nextKey());
    onChange((current) => [...current.slice(0, at), block, ...current.slice(at)]);
  };

  return (
    <div>
      <div>
        {blocks.map((block, index) => (
          <Fragment key={keys.current[index]}>
            {index > 0 && !full && <Inserter onPick={(type) => insert(index, newBlock(type))} />}
            <BlockCard
              block={block}
              index={index}
              count={blocks.length}
              animateIn={animateIn}
              errorFor={errorFor}
              touch={touch}
              onChange={(next) => onChange((current) => current.map((item, i) => (i === index ? next : item)))}
              onMove={(to) => {
                keys.current = moveItem(keys.current, index, to);
                onChange((current) => moveItem(current, index, to));
              }}
              onDuplicate={() => insert(index + 1, structuredClone(block))}
              onRemove={() => {
                keys.current.splice(index, 1);
                onChange((current) => current.filter((_, i) => i !== index));
              }}
            />
          </Fragment>
        ))}
      </div>
      <FieldError message={errorFor("blocks")} />
      <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-white/40 p-3">
        <p className="mb-2.5 px-1 text-[0.75rem] font-medium uppercase tracking-[0.1em] text-ink-faint">{full ? `${L.blocks.max} blocks is the maximum` : "Add a block"}</p>
        {!full && <Palette onPick={(type) => insert(blocks.length, newBlock(type))} />}
      </div>
    </div>
  );
}
