"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import PostBody from "@/components/blog/PostBody";
import { TextAreaField, TextField } from "@/components/contact/Field";
import PageHeader from "./PageHeader";
import { AdminLink, GlassPanel, Notice } from "./ui";
import { EditorPanel, ErrorSummary, FieldError, SaveBar, SideColumn, counter } from "./sections/EditorKit";
import { useSectionEditor } from "./sections/useSectionEditor";
import BlockEditor, { ImportText } from "./journal/BlockEditor";
import { saveServicePageAction } from "@/app/admin/actions/services";
import { serviceOptions } from "@/data/inquiry";
import { servicePagePath, type ServicePage } from "@/data/offerings";
import { COMPANY } from "@/data/site";
import { POST_LIMITS, SERVICE_PAGE_LIMITS as L, servicePageSchema } from "@/lib/validation/admin";
import { cn } from "@/lib/utils";

interface Choice {
  slug: string;
  title: string;
  /** Published on the site — hidden items can be picked but won't show until they are. */
  live: boolean;
}

/** Tick items to show them on the page; they appear in the order they were ticked. */
function RelatedPicker({ label, hint, options, value, onChange, error }: { label: string; hint: string; options: Choice[]; value: string[]; onChange: (next: string[]) => void; error?: string }) {
  const full = value.length >= L.related.max;
  return (
    <fieldset>
      <legend className="text-[0.875rem] font-medium text-ink">{label}</legend>
      <p className="mt-1 text-[0.8125rem] text-ink-dim">{hint}</p>
      {options.length === 0 ? (
        <p className="mt-3 text-[0.8125rem] text-ink-faint">Nothing to pick yet.</p>
      ) : (
        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {options.map((option) => {
            const position = value.indexOf(option.slug);
            const checked = position !== -1;
            return (
              <li key={option.slug}>
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-[0.875rem] transition-colors",
                    checked ? "border-brand/50 text-ink" : "border-line text-ink-dim hover:border-line-strong",
                    !checked && full && "cursor-not-allowed opacity-50"
                  )}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    disabled={!checked && full}
                    onChange={() => onChange(checked ? value.filter((slug) => slug !== option.slug) : [...value, option.slug])}
                  />
                  <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[0.75rem] tabular-nums", checked ? "border-brand bg-brand text-white" : "border-line-strong")}>
                    {checked ? position + 1 : ""}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{option.title}</span>
                  {!option.live && <span className="shrink-0 text-[0.75rem] text-amber-600">Hidden</span>}
                </label>
              </li>
            );
          })}
        </ul>
      )}
      <FieldError message={error} />
    </fieldset>
  );
}

export default function ServicePageEditor({
  id,
  service,
  initial,
  editedAt,
  projects,
  posts,
}: {
  id: string;
  service: { title: string; published: boolean; tags: string[] };
  initial: ServicePage;
  editedAt: string | null;
  projects: Choice[];
  posts: Choice[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [importing, setImporting] = useState(false);

  const submit = useCallback((values: ServicePage) => saveServicePageAction(id, values), [id]);
  const onSaved = useCallback(() => router.refresh(), [router]);
  const editor = useSectionEditor({ initial, defaults: initial, schema: servicePageSchema, updatedAt: editedAt, submit, onSaved });
  const { values, change, patch, errorFor, touch } = editor;

  const words = useMemo(
    () =>
      values.blocks
        .map((block) => ("text" in block ? block.text : block.type === "list" ? block.items.join(" ") : block.type === "table" ? [...block.head, ...block.rows.flat()].join(" ") : ""))
        .join(" ")
        .split(/\s+/)
        .filter(Boolean).length,
    [values.blocks]
  );
  const live = values.published && service.published;
  const slugChanged = initial.published && editedAt !== null && values.slug !== initial.slug;
  const seoTitle = values.seoTitle || values.heading || "Page heading";
  const seoDescription = values.seoDescription || values.intro || "The intro shows here in search results.";

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Service page"
        title={service.title}
        description="The service's own page: a heading, an intro, the full write-up in blocks, and the case studies and articles that back it up. Nothing shows on the site until it's published."
        actions={
          <>
            <Link href={`/admin/services/${id}`} className="nx-underline self-center text-[0.875rem] text-ink-dim hover:text-ink">
              ← Service card
            </Link>
            {initial.published && service.published && editedAt && (
              <AdminLink href={servicePagePath(initial.slug)} external variant="secondary">
                View page ↗
              </AdminLink>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="min-w-0 space-y-5">
          <ErrorSummary count={editor.errorCount} />
          {!service.published && <Notice tone="warning">This service is hidden, so its page stays offline even when published. Show the service first.</Notice>}

          {/* ---------- Basics ---------- */}
          <EditorPanel title="Page" description="The address, the heading people land on and the paragraph under it.">
            <TextField
              label="URL slug"
              value={values.slug}
              maxLength={L.slug.max}
              onChange={(event) => patch({ slug: event.target.value.toLowerCase().replace(/\s+/g, "-") })}
              onBlur={() => touch("slug")}
              error={errorFor("slug")}
              hint={`${servicePagePath(values.slug || "…")} · name the service the way people search for it, e.g. mobile-app-development`}
            />
            {slugChanged && <Notice tone="warning">Changing the URL of a live page breaks links people (and Google) already have to the old address.</Notice>}
            <TextField
              label="Heading"
              value={values.heading}
              maxLength={L.heading.max}
              onChange={(event) => patch({ heading: event.target.value })}
              onBlur={() => touch("heading")}
              error={errorFor("heading")}
              hint={`The page's main heading — name the service and the audience, e.g. "Truck Dispatching for Owner-Operators" · ${counter(values.heading, L.heading.max)}`}
            />
            <TextAreaField
              label="Intro"
              rows={3}
              value={values.intro}
              maxLength={L.intro.max}
              onChange={(event) => patch({ intro: event.target.value })}
              onBlur={() => touch("intro")}
              error={errorFor("intro")}
              hint="Two or three sentences that say plainly what the service is and who it's for."
              footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(values.intro, L.intro.max)}</span>}
            />
            <fieldset>
              <legend className="text-[0.875rem] font-medium text-ink">Contact form service</legend>
              <p className="mt-1 text-[0.8125rem] text-ink-dim">Pre-selected when someone clicks the page&apos;s call to action.</p>
              <div role="radiogroup" className="mt-3 flex flex-wrap gap-2">
                {serviceOptions.map((option) => {
                  const selected = option.value === values.enquiry;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => patch({ enquiry: option.value })}
                      className={cn(
                        "rounded-full border bg-white px-3.5 py-2 text-[0.8125rem] font-medium transition-colors",
                        selected ? "border-brand text-brand-deep ring-2 ring-brand/20" : "border-line text-ink-dim hover:border-line-strong hover:text-ink"
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <FieldError message={errorFor("enquiry")} />
            </fieldset>
          </EditorPanel>

          {/* ---------- Content ---------- */}
          <GlassPanel className="p-5 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[1.125rem] font-medium tracking-[-0.02em] text-ink">Content</h2>
                <p className="mt-1 text-[0.875rem] text-ink-dim">
                  {values.blocks.length} blocks · {words} words
                  {words < 600 && <span className="text-ink-faint"> · aim for 600–1,000</span>}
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
                          change((current) => ({ ...current, blocks: mode === "replace" ? blocks : [...current.blocks, ...blocks].slice(0, POST_LIMITS.blocks.max) }));
                          setImporting(false);
                        }}
                      />
                    </div>
                  )}
                  <BlockEditor blocks={values.blocks} onChange={(update) => change((current) => ({ ...current, blocks: update(current.blocks) }))} errorFor={errorFor} touch={touch} animateIn={editor.mounted.current} />
                </>
              ) : (
                <div className="rounded-[1.25rem] border border-line bg-paper px-5 py-8 md:px-10 md:py-12">
                  <p className="text-eyebrow uppercase text-ink-faint">Services · {service.title}</p>
                  <h1 className="mt-4 max-w-[22ch] text-[clamp(1.75rem,3.4vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.035em] text-ink">{values.heading || "Page heading"}</h1>
                  <p className="mt-4 max-w-[62ch] text-[1.0625rem] leading-[1.7] text-ink-dim">{values.intro}</p>
                  <PostBody blocks={values.blocks} className="mt-10 max-w-[68ch] border-t border-line pt-10" />
                </div>
              )}
            </div>
          </GlassPanel>

          {/* ---------- Related ---------- */}
          <EditorPanel title="Proof" description="Case studies and articles shown under the write-up, linked both ways with the service.">
            <RelatedPicker label="Case studies" hint={`Up to ${L.related.max}, in the order you tick them.`} options={projects} value={values.projects} onChange={(next) => patch({ projects: next })} error={errorFor("projects")} />
            <RelatedPicker label="Journal articles" hint={`Up to ${L.related.max}, in the order you tick them.`} options={posts} value={values.posts} onChange={(next) => patch({ posts: next })} error={errorFor("posts")} />
          </EditorPanel>

          {/* ---------- SEO ---------- */}
          <EditorPanel title="Search & sharing" description="Optional. Leave empty to use the heading and intro.">
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-[0.75rem] text-ink-faint">Google preview</p>
              <p className="mt-2 truncate text-[0.8125rem] text-emerald-700">
                {COMPANY.url.replace(/^https?:\/\//, "")} › services › {values.slug || "…"}
              </p>
              <p className="mt-0.5 truncate text-[1.125rem] text-[#1a0dab]">{seoTitle}</p>
              <p className="mt-0.5 line-clamp-2 text-[0.8125rem] leading-[1.5] text-ink-dim">{seoDescription}</p>
            </div>
            <TextField label="Search title" optional value={values.seoTitle} maxLength={POST_LIMITS.seoTitle.max} onChange={(event) => patch({ seoTitle: event.target.value })} error={errorFor("seoTitle")} hint={`Best under 60 characters · ${counter(values.seoTitle, POST_LIMITS.seoTitle.max)}`} />
            <TextAreaField
              label="Search description"
              optional
              rows={2}
              value={values.seoDescription}
              maxLength={POST_LIMITS.seoDescription.max}
              onChange={(event) => patch({ seoDescription: event.target.value })}
              error={errorFor("seoDescription")}
              hint="Best between 120 and 160 characters."
              footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(values.seoDescription, POST_LIMITS.seoDescription.max)}</span>}
            />
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Published"
          visibleHint={live ? `Live at ${servicePagePath(values.slug)}.` : "Waiting for the service to be shown."}
          lastSaved={editor.lastSaved}
          summary={`${words} words · ${values.projects.length} case studies · ${values.posts.length} articles`}
          canRestore={false}
          onRestore={editor.restoreDefaults}
        />
      </div>

      <SaveBar dirty={editor.dirty || !editedAt} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
