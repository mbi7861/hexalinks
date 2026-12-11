"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, type ReactNode } from "react";
import { TextAreaField, TextField } from "@/components/contact/Field";
import PageHeader from "../PageHeader";
import { AdminLink, GlassPanel, Notice, Switch } from "../ui";
import { AddButton, EditorPanel, ErrorSummary, FieldError, ListRow, MediaField, SaveBar, Segmented, SideColumn, counter } from "../sections/EditorKit";
import { moveItem, useSectionEditor } from "../sections/useSectionEditor";
import { saveProjectAction } from "@/app/admin/actions/projects";
import {
  ATTRIBUTION_LABELS,
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_LABELS,
  parseVideo,
  projectPath,
  type Project,
  type ProjectStep,
} from "@/data/portfolio";
import { PROJECT_LIMITS as L, projectSchema } from "@/lib/validation/admin";

const slugFrom = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, L.slug.max);

const previewable = (src: string) => /^https:\/\/[^\s]+$/.test(src) || /^\/(?!\/)/.test(src);

/* ─────────────────────────────── Field helpers ────────────────────────────── */

function StoryField({
  label,
  value,
  onChange,
  onBlur,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
}) {
  return (
    <TextAreaField
      label={label}
      rows={4}
      value={value}
      maxLength={L.story.max}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      error={error}
      footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(value, L.story.max)}</span>}
    />
  );
}

function OptionalBlock({
  title,
  description,
  enabled,
  onToggle,
  children,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  children: ReactNode;
}) {
  return (
    <EditorPanel title={title} description={description}>
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white/80 p-4">
        <p className="text-[0.9375rem] font-medium text-ink">{enabled ? "Shown on the case study" : "Not shown"}</p>
        <Switch checked={enabled} onChange={onToggle} label={`Show ${title.toLowerCase()}`} />
      </div>
      {enabled && children}
    </EditorPanel>
  );
}

/* ───────────────────────────────── Editor ────────────────────────────────── */

export default function ProjectEditor({
  id,
  initial,
  updatedAt,
}: {
  id: string | null;
  initial: Project;
  updatedAt: string | null;
}) {
  const router = useRouter();
  const slugTouched = useRef(Boolean(id));
  const savedSlug = useRef(initial.slug);

  const submit = useCallback((values: Project) => saveProjectAction(id, values), [id]);
  const onSaved = useCallback(
    (data: { updatedAt: string } | undefined) => {
      const saved = data as { id?: string; slug?: string } | undefined;
      if (saved?.slug) savedSlug.current = saved.slug;
      if (!id && saved?.id) router.replace(`/admin/projects/${saved.id}`);
      else router.refresh();
    },
    [id, router]
  );

  const editor = useSectionEditor({ initial, defaults: initial, schema: projectSchema, updatedAt, submit, onSaved });
  const { values, change, patch, errorFor, touch } = editor;

  const updateList = <K extends "process" | "features">(key: K, index: number, next: Partial<ProjectStep>) =>
    change((current) => ({ ...current, [key]: current[key].map((item, i) => (i === index ? { ...item, ...next } : item)) }));

  const video = parseVideo(values.video);
  const slugChanged = Boolean(id) && values.slug !== savedSlug.current && values.published;

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow={id ? "Edit project" : "New project"}
        title={id ? initial.title || "Edit project" : "Create a project"}
        description="Everything on the case study page. Fields marked Optional can stay empty."
        actions={
          <>
            <Link href="/admin/projects" className="nx-underline self-center text-[0.875rem] text-ink-dim hover:text-ink">
              ← All projects
            </Link>
            {id && initial.published && (
              <AdminLink href={projectPath(initial.slug)} external variant="secondary">
                View case study ↗
              </AdminLink>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="space-y-5">
          <ErrorSummary count={editor.errorCount} />

          {/* ---------- Basics ---------- */}
          <EditorPanel title="Basics" description="What shows on the Work page and home page cards.">
            <div className="grid gap-4 md:grid-cols-2">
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
                hint={`/portfolio/${values.slug || "…"}`}
              />
            </div>
            {slugChanged && (
              <Notice tone="warning">Changing the URL of a live project breaks links people already have to the old address.</Notice>
            )}
            <TextField
              label="Tagline"
              value={values.tagline}
              maxLength={L.tagline.max}
              onChange={(event) => patch({ tagline: event.target.value })}
              onBlur={() => touch("tagline")}
              error={errorFor("tagline")}
              hint={`e.g. White-Label Digital Health Platform · ${counter(values.tagline, L.tagline.max)}`}
            />
            <TextAreaField
              label="Summary"
              rows={3}
              value={values.summary}
              maxLength={L.summary.max}
              onChange={(event) => patch({ summary: event.target.value })}
              onBlur={() => touch("summary")}
              error={errorFor("summary")}
              footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(values.summary, L.summary.max)}</span>}
            />
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_9rem]">
              <Segmented
                label="Category"
                value={values.category}
                options={PROJECT_CATEGORIES.map((category) => ({ value: category, label: PROJECT_CATEGORY_LABELS[category] }))}
                onChange={(category) => patch({ category })}
              />
              <TextField
                label="Year"
                inputMode="numeric"
                maxLength={4}
                value={values.year}
                onChange={(event) => patch({ year: event.target.value.replace(/\D/g, "") })}
                onBlur={() => touch("year")}
                error={errorFor("year")}
              />
            </div>
            <Segmented
              label="Attribution"
              value={values.attribution}
              options={[
                { value: "team", label: ATTRIBUTION_LABELS.team, hint: "Built by team members before or outside Hexalinks" },
                { value: "company", label: ATTRIBUTION_LABELS.company, hint: "Delivered by Hexalinks, client agreed to be named" },
              ]}
              onChange={(attribution) => patch({ attribution })}
            />
            <MediaField
              label="Cover image"
              hint="Shown on cards and at the top of the case study. Wide images work best."
              value={values.cover}
              onChange={(cover) => patch({ cover })}
              errorFor={errorFor}
              touch={touch}
              path="cover"
            />
          </EditorPanel>

          {/* ---------- Story ---------- */}
          <EditorPanel title="The story" description="The brief, then challenge → solution → what was delivered.">
            <TextField
              label="Headline"
              value={values.headline}
              maxLength={L.headline.max}
              onChange={(event) => patch({ headline: event.target.value })}
              onBlur={() => touch("headline")}
              error={errorFor("headline")}
              hint={`The statement beside the image · ${counter(values.headline, L.headline.max)}`}
            />
            <MediaField label="Image beside the headline" value={values.heroImage} onChange={(heroImage) => patch({ heroImage })} errorFor={errorFor} touch={touch} path="heroImage" />
            <StoryField label="The challenge" value={values.challenge} onChange={(challenge) => patch({ challenge })} onBlur={() => touch("challenge")} error={errorFor("challenge")} />
            <StoryField label="The solution" value={values.solution} onChange={(solution) => patch({ solution })} onBlur={() => touch("solution")} error={errorFor("solution")} />
            <StoryField
              label="What was delivered"
              value={values.deliverables}
              onChange={(deliverables) => patch({ deliverables })}
              onBlur={() => touch("deliverables")}
              error={errorFor("deliverables")}
            />
          </EditorPanel>

          {/* ---------- Process ---------- */}
          <EditorPanel title="How it was built" description="The stages along the rail, in order.">
            <ol className="space-y-3">
              {values.process.map((step, index) => (
                <ListRow
                  key={index}
                  index={index}
                  count={values.process.length}
                  noun="Stage"
                  canRemove={values.process.length > L.process.min}
                  animateIn={editor.mounted.current}
                  onMove={(to) => change((current) => ({ ...current, process: moveItem(current.process, index, to) }))}
                  onRemove={() => change((current) => ({ ...current, process: current.process.filter((_, i) => i !== index) }))}
                >
                  <TextField label="Stage name" value={step.title} maxLength={L.step.title.max} onChange={(event) => updateList("process", index, { title: event.target.value })} onBlur={() => touch(`process.${index}.title`)} error={errorFor(`process.${index}.title`)} />
                  <TextAreaField label="What happened" rows={2} value={step.body} maxLength={L.step.body.max} onChange={(event) => updateList("process", index, { body: event.target.value })} onBlur={() => touch(`process.${index}.body`)} error={errorFor(`process.${index}.body`)} />
                </ListRow>
              ))}
            </ol>
            <FieldError message={errorFor("process")} />
            <AddButton
              onClick={() => change((current) => ({ ...current, process: [...current.process, { title: "", body: "" }] }))}
              disabled={values.process.length >= L.process.max}
              limit={`${L.process.max} stages is the maximum`}
            >
              + Add stage
            </AddButton>
          </EditorPanel>

          {/* ---------- Features ---------- */}
          <EditorPanel title="Key features" description="The blue band on the case study.">
            <TextField
              label="Heading"
              value={values.featuresTitle}
              maxLength={L.featuresTitle.max}
              onChange={(event) => patch({ featuresTitle: event.target.value })}
              onBlur={() => touch("featuresTitle")}
              error={errorFor("featuresTitle")}
              hint="e.g. What Makes Wow Learn Powerful"
            />
            <ol className="space-y-3">
              {values.features.map((feature, index) => (
                <ListRow
                  key={index}
                  index={index}
                  count={values.features.length}
                  noun="Feature"
                  canRemove={values.features.length > L.features.min}
                  animateIn={editor.mounted.current}
                  onMove={(to) => change((current) => ({ ...current, features: moveItem(current.features, index, to) }))}
                  onRemove={() => change((current) => ({ ...current, features: current.features.filter((_, i) => i !== index) }))}
                >
                  <TextField label="Title" value={feature.title} maxLength={L.step.title.max} onChange={(event) => updateList("features", index, { title: event.target.value })} onBlur={() => touch(`features.${index}.title`)} error={errorFor(`features.${index}.title`)} />
                  <TextAreaField label="Description" rows={2} value={feature.body} maxLength={L.step.body.max} onChange={(event) => updateList("features", index, { body: event.target.value })} onBlur={() => touch(`features.${index}.body`)} error={errorFor(`features.${index}.body`)} />
                </ListRow>
              ))}
            </ol>
            <FieldError message={errorFor("features")} />
            <AddButton
              onClick={() => change((current) => ({ ...current, features: [...current.features, { title: "", body: "" }] }))}
              disabled={values.features.length >= L.features.max}
              limit={`${L.features.max} features is the maximum`}
            >
              + Add feature
            </AddButton>
          </EditorPanel>

          {/* ---------- Screens ---------- */}
          <EditorPanel
            title="Screens"
            description={values.category === "mobile" ? "Shown in phone frames, in this order." : "Shown in browser windows; the first one is wide."}
          >
            <ol className="space-y-3">
              {values.screens.map((screen, index) => (
                <ListRow
                  key={index}
                  index={index}
                  count={values.screens.length}
                  noun="Screen"
                  canRemove
                  animateIn={editor.mounted.current}
                  onMove={(to) => change((current) => ({ ...current, screens: moveItem(current.screens, index, to) }))}
                  onRemove={() => change((current) => ({ ...current, screens: current.screens.filter((_, i) => i !== index) }))}
                >
                  <MediaField
                    label="Screenshot"
                    tall={values.category === "mobile"}
                    value={screen}
                    onChange={(next) => change((current) => ({ ...current, screens: current.screens.map((item, i) => (i === index ? next : item)) }))}
                    errorFor={errorFor}
                    touch={touch}
                    path={`screens.${index}`}
                  />
                </ListRow>
              ))}
            </ol>
            <FieldError message={errorFor("screens")} />
            <AddButton
              onClick={() =>
                change((current) => ({
                  ...current,
                  screens: [...current.screens, { src: "", alt: `${current.title || "Project"} — screen ${current.screens.length + 1}` }],
                }))
              }
              disabled={values.screens.length >= L.screens.max}
              limit={`${L.screens.max} screens is the maximum`}
            >
              + Add screen
            </AddButton>
          </EditorPanel>

          {/* ---------- Video ---------- */}
          <EditorPanel title="Video" description="A video file (.mp4 / .webm) or a YouTube link. Optional.">
            <TextField
              label="Video link"
              optional
              value={values.video}
              onChange={(event) => patch({ video: event.target.value.trim() })}
              onBlur={() => touch("video")}
              error={errorFor("video")}
              hint={video ? (video.kind === "youtube" ? `YouTube video · ${video.id}` : "Video file — plays muted on a loop") : "Leave empty for no video."}
            />
          </EditorPanel>

          <OptionalBlock
            title="Video story"
            description="The title and text beside the video. Without it, the video uses the project summary."
            enabled={values.showcase !== null}
            onToggle={(enabled) =>
              patch({ showcase: enabled ? { title: "", body: "", orientation: values.category === "mobile" ? "portrait" : "landscape" } : null })
            }
          >
            {values.showcase && (
              <>
                <TextField
                  label="Title"
                  value={values.showcase.title}
                  maxLength={L.showcase.title.max}
                  onChange={(event) => patch({ showcase: { ...values.showcase!, title: event.target.value } })}
                  onBlur={() => touch("showcase.title")}
                  error={errorFor("showcase.title")}
                />
                <TextAreaField
                  label="Text"
                  rows={3}
                  value={values.showcase.body}
                  maxLength={L.showcase.body.max}
                  onChange={(event) => patch({ showcase: { ...values.showcase!, body: event.target.value } })}
                  onBlur={() => touch("showcase.body")}
                  error={errorFor("showcase.body")}
                />
                <Segmented
                  label="Video frame"
                  value={values.showcase.orientation}
                  options={[
                    { value: "portrait", label: "Phone", hint: "Tall video" },
                    { value: "landscape", label: "Wide", hint: "16:9 video" },
                  ]}
                  onChange={(orientation) => patch({ showcase: { ...values.showcase!, orientation } })}
                />
              </>
            )}
          </OptionalBlock>

          <OptionalBlock
            title="Quote"
            description="A few words from the person who built it."
            enabled={values.testimonial !== null}
            onToggle={(enabled) => patch({ testimonial: enabled ? { quote: "", name: "", role: "", photo: "" } : null })}
          >
            {values.testimonial && (
              <>
                <TextAreaField
                  label="Quote"
                  rows={3}
                  value={values.testimonial.quote}
                  maxLength={L.quote.max}
                  onChange={(event) => patch({ testimonial: { ...values.testimonial!, quote: event.target.value } })}
                  onBlur={() => touch("testimonial.quote")}
                  error={errorFor("testimonial.quote")}
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <TextField
                    label="Name"
                    value={values.testimonial.name}
                    onChange={(event) => patch({ testimonial: { ...values.testimonial!, name: event.target.value } })}
                    onBlur={() => touch("testimonial.name")}
                    error={errorFor("testimonial.name")}
                  />
                  <TextField
                    label="Role"
                    optional
                    value={values.testimonial.role}
                    onChange={(event) => patch({ testimonial: { ...values.testimonial!, role: event.target.value } })}
                    onBlur={() => touch("testimonial.role")}
                    error={errorFor("testimonial.role")}
                  />
                </div>
                <TextField
                  label="Photo link"
                  optional
                  value={values.testimonial.photo}
                  onChange={(event) => patch({ testimonial: { ...values.testimonial!, photo: event.target.value.trim() } })}
                  onBlur={() => touch("testimonial.photo")}
                  error={errorFor("testimonial.photo")}
                  hint="Leave empty to show initials."
                />
              </>
            )}
          </OptionalBlock>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Show on the site"
          visibleHint="On the Work page, with its own case study page."
          lastSaved={editor.lastSaved}
          summary={`${values.process.length} stages · ${values.features.length} features · ${values.screens.length} screens`}
          canRestore={false}
          onRestore={editor.restoreDefaults}
        >
          <GlassPanel className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[0.9375rem] font-medium text-ink">Featured</p>
                <p className="mt-0.5 text-[0.8125rem] text-ink-dim">Large card on the home page.</p>
              </div>
              <Switch checked={values.featured} onChange={(featured) => patch({ featured })} label="Featured on the home page" />
            </div>
          </GlassPanel>

          <GlassPanel className="overflow-hidden p-3">
            <p className="px-2 pb-2 pt-1 text-eyebrow uppercase text-ink-faint">Card preview</p>
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-line bg-paper-2">
              {previewable(values.cover.src) && <Image src={values.cover.src} alt="" fill unoptimized sizes="300px" className="object-cover" />}
            </div>
            <div className="px-2 pb-1 pt-3">
              <p className="truncate text-[1rem] font-medium tracking-[-0.02em] text-ink">{values.title || "Project title"}</p>
              <p className="text-[0.8125rem] text-brand-deep">
                {PROJECT_CATEGORY_LABELS[values.category]} · {values.year}
              </p>
              <p className="mt-1.5 line-clamp-2 text-[0.8125rem] text-ink-dim">{values.summary || "The summary appears here."}</p>
            </div>
          </GlassPanel>
        </SideColumn>
      </div>

      <SaveBar dirty={editor.dirty || !id} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
