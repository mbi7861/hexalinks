"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import PostBody from "@/components/blog/PostBody";
import PostCover from "@/components/blog/PostCover";
import { TextAreaField, TextField } from "@/components/contact/Field";
import PageHeader from "../PageHeader";
import { AdminLink, GlassPanel, Notice, Switch } from "../ui";
import { EditorPanel, ErrorSummary, FieldError, MediaField, SaveBar, SideColumn, counter } from "../sections/EditorKit";
import { useSectionEditor } from "../sections/useSectionEditor";
import BlockEditor, { ImportText } from "./BlockEditor";
import { savePostAction } from "@/app/admin/actions/journal";
import { formatPostDate, postPath, readingMinutes, today, type Post } from "@/data/journal";
import { COMPANY } from "@/data/site";
import { POST_LIMITS as L, postSchema } from "@/lib/validation/admin";
import { cn } from "@/lib/utils";

const slugFrom = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, L.slug.max)
    .replace(/-+$/, "");

/** Chips for tags: Enter or comma adds, Backspace on an empty field removes the last. */
function TagInput({ tags, onChange, error }: { tags: string[]; onChange: (tags: string[]) => void; error?: string }) {
  const [draft, setDraft] = useState("");
  const id = useId();
  const full = tags.length >= L.tags.max;

  const add = (raw: string) => {
    const tag = raw.trim().replace(/^#/, "").slice(0, L.tags.length);
    setDraft("");
    if (!tag || full || tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) return;
    onChange([...tags, tag]);
  };

  return (
    <div>
      <div className={cn("flex min-h-[3.25rem] flex-wrap items-center gap-1.5 rounded-xl border bg-white px-3 py-2 transition-colors focus-within:border-brand-soft", error ? "border-danger/70" : "border-line hover:border-line-strong")}>
        <label htmlFor={id} className="sr-only">
          Tags
        </label>
        {tags.map((tag) => (
          <span key={tag} className="flex items-center gap-1 rounded-full bg-brand/[0.08] py-1 pl-2.5 pr-1 text-[0.8125rem] text-brand-deep">
            #{tag}
            <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(tags.filter((item) => item !== tag))} className="flex h-5 w-5 items-center justify-center rounded-full text-[0.6875rem] hover:bg-brand/15">
              ✕
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={full}
          placeholder={full ? `${L.tags.max} tags is the maximum` : tags.length ? "Add another…" : "Tags — press Enter after each"}
          onChange={(event) => {
            const value = event.target.value;
            if (value.includes(",")) value.split(",").forEach(add);
            else setDraft(value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add(draft);
            } else if (event.key === "Backspace" && !draft && tags.length) {
              onChange(tags.slice(0, -1));
            }
          }}
          onBlur={() => add(draft)}
          className="min-w-[8rem] flex-1 bg-transparent py-1 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:outline-none"
        />
      </div>
      {error ? <FieldError message={error} /> : <p className="mt-2 text-[0.8125rem] text-ink-faint">Optional · up to {L.tags.max}</p>}
    </div>
  );
}

export default function PostEditor({ id, initial, updatedAt, topics }: { id: string | null; initial: Post; updatedAt: string | null; topics: string[] }) {
  const router = useRouter();
  const slugTouched = useRef(Boolean(id));
  const savedSlug = useRef(initial.slug);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [importing, setImporting] = useState(false);
  const topicListId = useId();

  const submit = useCallback((values: Post) => savePostAction(id, values), [id]);
  const onSaved = useCallback(
    (data: { updatedAt: string } | undefined) => {
      const saved = data as { id?: string; slug?: string } | undefined;
      if (saved?.slug) savedSlug.current = saved.slug;
      if (!id && saved?.id) router.replace(`/admin/journal/${saved.id}`);
      else router.refresh();
    },
    [id, router]
  );

  const editor = useSectionEditor({ initial, defaults: initial, schema: postSchema, updatedAt, submit, onSaved });
  const { values, change, patch, errorFor, touch } = editor;

  const minutes = readingMinutes(values);
  const words = useMemo(
    () =>
      values.blocks
        .map((block) => ("text" in block ? block.text : block.type === "list" ? block.items.join(" ") : ""))
        .join(" ")
        .split(/\s+/)
        .filter(Boolean).length,
    [values.blocks]
  );
  const scheduled = values.published && values.publishedAt > today();
  const slugChanged = Boolean(id) && values.slug !== savedSlug.current && initial.published;
  const seoTitle = values.seoTitle || values.title || "Article title";
  const seoDescription = values.seoDescription || values.excerpt || "The excerpt shows here in search results.";

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow={id ? "Edit article" : "New article"}
        title={id ? initial.title || "Edit article" : "Write an article"}
        description="Write in blocks — headings, paragraphs, lists, images, code and more. Everything is saved to the database; nothing shows on the site until it's published."
        actions={
          <>
            <Link href="/admin/journal" className="nx-underline self-center text-[0.875rem] text-ink-dim hover:text-ink">
              ← All articles
            </Link>
            {id && initial.published && initial.publishedAt <= today() && (
              <AdminLink href={postPath(initial.slug)} external variant="secondary">
                View article ↗
              </AdminLink>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="min-w-0 space-y-5">
          <ErrorSummary count={editor.errorCount} />

          {/* ---------- Basics ---------- */}
          <EditorPanel title="Article" description="The title, the link and what shows on the Journal cards.">
            <TextField
              label="Title"
              value={values.title}
              maxLength={L.title.max}
              onChange={(event) => {
                const title = event.target.value;
                patch(slugTouched.current ? { title } : { title, slug: slugFrom(title) });
              }}
              onBlur={() => touch("title")}
              error={errorFor("title")}
              hint={counter(values.title, L.title.max)}
            />
            <TextField
              label="URL slug"
              value={values.slug}
              maxLength={L.slug.max}
              onChange={(event) => {
                slugTouched.current = true;
                patch({ slug: event.target.value.toLowerCase().replace(/\s+/g, "-") });
              }}
              onBlur={() => touch("slug")}
              error={errorFor("slug")}
              hint={`/blog/${values.slug || "…"}`}
            />
            {slugChanged && <Notice tone="warning">Changing the URL of a published article breaks links people (and Google) already have to the old address.</Notice>}
            <TextAreaField
              label="Excerpt"
              rows={3}
              value={values.excerpt}
              maxLength={L.excerpt.max}
              onChange={(event) => patch({ excerpt: event.target.value })}
              onBlur={() => touch("excerpt")}
              error={errorFor("excerpt")}
              hint="One or two sentences — shown on cards, under the title, and in search results."
              footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(values.excerpt, L.excerpt.max)}</span>}
            />
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <TextField
                  label="Topic"
                  list={topicListId}
                  value={values.topic}
                  maxLength={L.topic.max}
                  onChange={(event) => patch({ topic: event.target.value })}
                  onBlur={() => touch("topic")}
                  error={errorFor("topic")}
                  hint={topics.length ? "Pick an existing topic or type a new one" : "e.g. Design Tips — used for the Journal filters"}
                />
                <datalist id={topicListId}>
                  {topics.map((topic) => (
                    <option key={topic} value={topic} />
                  ))}
                </datalist>
              </div>
              <TagInput tags={values.tags} onChange={(tags) => patch({ tags })} error={errorFor("tags")} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Author"
                value={values.author.name}
                maxLength={60}
                onChange={(event) => patch({ author: { ...values.author, name: event.target.value } })}
                onBlur={() => touch("author.name")}
                error={errorFor("author.name")}
                hint="“Hexalinks” credits the company; a team member's name links to their profile in search results"
              />
              <TextField label="Author's role" optional value={values.author.role} maxLength={60} onChange={(event) => patch({ author: { ...values.author, role: event.target.value } })} error={errorFor("author.role")} hint="e.g. Founder, Frontend Lead" />
            </div>
          </EditorPanel>

          {/* ---------- Cover ---------- */}
          <EditorPanel title="Cover" description="Without an image, the Journal draws brand artwork for the article from its topic.">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white/80 p-4">
              <p className="text-[0.9375rem] font-medium text-ink">{values.cover ? "Using a cover image" : "Using generated artwork"}</p>
              <Switch checked={values.cover !== null} onChange={(enabled) => patch({ cover: enabled ? { src: "", alt: values.title } : null })} label="Use a cover image" />
            </div>
            {values.cover && (
              <MediaField label="Cover image" hint="https:// link — wide images (16:9 or wider) work best." value={values.cover} onChange={(cover) => patch({ cover })} errorFor={errorFor} touch={touch} path="cover" />
            )}
          </EditorPanel>

          {/* ---------- Content ---------- */}
          <GlassPanel className="p-5 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[1.125rem] font-medium tracking-[-0.02em] text-ink">Content</h2>
                <p className="mt-1 text-[0.875rem] text-ink-dim">
                  {values.blocks.length} blocks · {words} words · {minutes} min read
                </p>
              </div>
              <div className="flex items-center gap-2">
                {tab === "write" && !importing && (
                  <button type="button" onClick={() => setImporting(true)} className="rounded-full border border-line-strong bg-white/80 px-3.5 py-1.5 text-[0.8125rem] font-medium text-ink transition-colors hover:border-ink/40">
                    Paste a draft
                  </button>
                )}
                <div role="tablist" aria-label="Editor mode" className="flex rounded-full bg-ink/[0.06] p-1">
                  {(["write", "preview"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      role="tab"
                      aria-selected={tab === mode}
                      onClick={() => setTab(mode)}
                      className={cn("rounded-full px-3.5 py-1.5 text-[0.8125rem] font-medium capitalize transition-colors", tab === mode ? "bg-white text-ink shadow-[0_1px_4px_rgba(36,36,36,0.14)]" : "text-ink-dim hover:text-ink")}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6">
              {tab === "write" ? (
                <>
                  {importing && (
                    <div className="mb-4">
                      <ImportText
                        hasContent={values.blocks.some((block) => block.type !== "paragraph" || block.text.trim())}
                        onClose={() => setImporting(false)}
                        onImport={(blocks, mode) => {
                          change((current) => ({ ...current, blocks: mode === "replace" ? blocks : [...current.blocks, ...blocks].slice(0, L.blocks.max) }));
                          setImporting(false);
                        }}
                      />
                    </div>
                  )}
                  <BlockEditor blocks={values.blocks} onChange={(update) => change((current) => ({ ...current, blocks: update(current.blocks) }))} errorFor={errorFor} touch={touch} animateIn={editor.mounted.current} />
                </>
              ) : (
                <div className="rounded-[1.25rem] border border-line bg-paper px-5 py-8 md:px-10 md:py-12">
                  <p className="text-eyebrow uppercase text-ink-faint">
                    {values.topic || "Topic"} · {minutes} min read
                  </p>
                  <h1 className="mt-4 max-w-[22ch] text-[clamp(1.75rem,3.4vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.035em] text-ink">{values.title || "Article title"}</h1>
                  <p className="mt-4 max-w-[62ch] text-[1.0625rem] leading-[1.7] text-ink-dim">{values.excerpt}</p>
                  <PostBody blocks={values.blocks} className="mt-10 max-w-[68ch] border-t border-line pt-10" />
                </div>
              )}
            </div>
          </GlassPanel>

          {/* ---------- SEO ---------- */}
          <EditorPanel title="Search & sharing" description="Optional. Leave empty to use the title and excerpt.">
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-[0.75rem] text-ink-faint">Google preview</p>
              <p className="mt-2 truncate text-[0.8125rem] text-emerald-700">
                {COMPANY.url.replace(/^https?:\/\//, "")} › blog › {values.slug || "…"}
              </p>
              <p className="mt-0.5 truncate text-[1.125rem] text-[#1a0dab]">
                {seoTitle} | {COMPANY.name}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[0.8125rem] leading-[1.5] text-ink-dim">{seoDescription}</p>
            </div>
            <TextField label="Search title" optional value={values.seoTitle} maxLength={L.seoTitle.max} onChange={(event) => patch({ seoTitle: event.target.value })} error={errorFor("seoTitle")} hint={`Best under 60 characters · ${counter(values.seoTitle, L.seoTitle.max)}`} />
            <TextAreaField
              label="Search description"
              optional
              rows={2}
              value={values.seoDescription}
              maxLength={L.seoDescription.max}
              onChange={(event) => patch({ seoDescription: event.target.value })}
              error={errorFor("seoDescription")}
              hint="Best between 120 and 160 characters."
              footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(values.seoDescription, L.seoDescription.max)}</span>}
            />
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Published"
          visibleHint={scheduled ? `Scheduled — goes live on ${formatPostDate(values.publishedAt)}.` : "Live on the Journal."}
          lastSaved={editor.lastSaved}
          summary={`${words} words · ${minutes} min read`}
          canRestore={false}
          onRestore={editor.restoreDefaults}
        >
          <GlassPanel className="space-y-4 p-5">
            <TextField type="date" label="Publish date" value={values.publishedAt} onChange={(event) => patch({ publishedAt: event.target.value })} onBlur={() => touch("publishedAt")} error={errorFor("publishedAt")} hint="A future date schedules it." />
            <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
              <div>
                <p className="text-[0.9375rem] font-medium text-ink">Featured</p>
                <p className="mt-0.5 text-[0.8125rem] text-ink-dim">Large card at the top of the Journal.</p>
              </div>
              <Switch checked={values.featured} onChange={(featured) => patch({ featured })} label="Featured on the Journal" />
            </div>
          </GlassPanel>

          <GlassPanel className="overflow-hidden p-3">
            <p className="px-2 pb-2 pt-1 text-eyebrow uppercase text-ink-faint">Card preview</p>
            <div className="overflow-hidden rounded-xl border border-line bg-white">
              <PostCover post={{ slug: values.slug || "new-article", topic: values.topic || "Topic", cover: values.cover?.src ? values.cover : null }} size="sm" className="aspect-[16/10]" />
              <div className="p-3.5">
                <p className="text-[0.6875rem] uppercase tracking-[0.1em] text-ink-faint">{minutes} min read</p>
                <p className="mt-1.5 line-clamp-2 text-[1rem] font-medium leading-[1.3] tracking-[-0.02em] text-ink">{values.title || "Article title"}</p>
                <p className="mt-1.5 line-clamp-2 text-[0.8125rem] text-ink-dim">{values.excerpt || "The excerpt appears here."}</p>
                <p className="mt-3 text-[0.75rem] text-ink-faint">{values.publishedAt ? formatPostDate(values.publishedAt) : ""}</p>
              </div>
            </div>
          </GlassPanel>
        </SideColumn>
      </div>

      <SaveBar dirty={editor.dirty || !id} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
