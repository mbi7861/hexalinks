"use client";

import Link from "next/link";
import { TextAreaField, TextField } from "@/components/contact/Field";
import Principles from "@/components/about/Principles";
import PageHeader from "../PageHeader";
import { AdminLink } from "../ui";
import { AddButton, EditorPanel, ErrorSummary, FieldError, HeadingFields, ListRow, PreviewPanel, SaveBar, SideColumn, counter } from "./EditorKit";
import { moveItem, useSectionEditor } from "./useSectionEditor";
import {
  PRINCIPLE_SOURCES,
  PRINCIPLE_SOURCE_LABELS,
  principleText,
  principlesHeadline,
  principlesSectionDefaults,
  type PrincipleItem,
  type PrincipleSource,
  type PrincipleSourceTexts,
  type PrinciplesSectionContent,
} from "@/data/principles";
import { PRINCIPLES_SECTION_LIMITS as L, principlesSectionSchema } from "@/lib/validation/admin";
import { cn } from "@/lib/utils";

/** Where a linked text is edited. */
const SOURCE_EDITORS: Record<Exclude<PrincipleSource, "custom">, { href: string; name: string }> = {
  services: { href: "/admin/sections/services", name: "Services heading" },
  process: { href: "/admin/sections/process", name: "How we work" },
  team: { href: "/admin/sections/team", name: "Team" },
  ai: { href: "/admin/sections/ai", name: "Why Hexalinks" },
};

function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-[0.8125rem] transition-all duration-300 ease-out-expo",
        selected ? "border-brand bg-brand/[0.06] text-brand-deep ring-2 ring-brand/15" : "border-line bg-white text-ink-dim hover:border-line-strong hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

export default function PrinciplesSectionEditor({
  initial,
  updatedAt,
  sources,
}: {
  initial: PrinciplesSectionContent;
  updatedAt: string | null;
  /** The live texts habits can link to. */
  sources: PrincipleSourceTexts;
}) {
  const editor = useSectionEditor({ section: "principles", initial, defaults: principlesSectionDefaults, schema: principlesSectionSchema, updatedAt });
  const { values, change, patch, errorFor, touch } = editor;

  const update = (index: number, next: Partial<PrincipleItem>) =>
    change((current) => ({ ...current, principles: current.principles.map((item, i) => (i === index ? { ...item, ...next } : item)) }));

  const linkedCount = values.principles.filter((item) => item.source !== "custom").length;

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="About page"
        title="About habits"
        description="The “How we work” habits on the About page. A habit can use its own text or stay in sync with a sentence from another section."
        actions={
          <AdminLink href="/about" external variant="secondary">
            View on About ↗
          </AdminLink>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="space-y-5">
          <ErrorSummary count={editor.errorCount} />

          <EditorPanel title="Heading" description="The sticky column beside the habits.">
            <HeadingFields
              values={values}
              onChange={patch}
              errorFor={errorFor}
              touch={touch}
              limits={L}
              headlineHint={`{count} becomes “${principlesHeadline(["{count}"], values.principles.length)[0]}”`}
            />
          </EditorPanel>

          <EditorPanel title="Habits" description="Numbered in this order. Linked text updates on its own when you edit that section.">
            <ol className="space-y-3">
              {values.principles.map((item, index) => {
                const linkedText = principleText(item, sources);
                const missingAiPoint = item.source === "ai" && !sources.aiPoints[item.aiPoint];
                return (
                  <ListRow
                    key={index}
                    index={index}
                    count={values.principles.length}
                    noun="Habit"
                    canRemove={values.principles.length > L.principles.min}
                    animateIn={editor.mounted.current}
                    onMove={(to) => change((current) => ({ ...current, principles: moveItem(current.principles, index, to) }))}
                    onRemove={() => change((current) => ({ ...current, principles: current.principles.filter((_, i) => i !== index) }))}
                  >
                    <TextField
                      label="Title"
                      value={item.title}
                      maxLength={L.title.max}
                      onChange={(event) => update(index, { title: event.target.value })}
                      onBlur={() => touch(`principles.${index}.title`)}
                      error={errorFor(`principles.${index}.title`)}
                    />

                    <div>
                      <p className="mb-2 text-[0.8125rem] font-medium text-ink-dim">Text</p>
                      <div role="radiogroup" aria-label={`Text source for habit ${index + 1}`} className="flex flex-wrap gap-2">
                        {PRINCIPLE_SOURCES.map((source) => (
                          <Choice
                            key={source}
                            selected={item.source === source}
                            onClick={() =>
                              // Switching to own text starts from what the habit shows now.
                              update(index, source === "custom" ? { source, body: principleText(item, sources) } : { source })
                            }
                          >
                            {PRINCIPLE_SOURCE_LABELS[source]}
                          </Choice>
                        ))}
                      </div>
                    </div>

                    {item.source === "ai" && (
                      <div>
                        <p className="mb-2 text-[0.8125rem] font-medium text-ink-dim">Which AI point</p>
                        <div role="radiogroup" aria-label={`AI point for habit ${index + 1}`} className="flex flex-wrap gap-2">
                          {sources.aiPoints.map((point, pointIndex) => (
                            <Choice key={pointIndex} selected={item.aiPoint === pointIndex} onClick={() => update(index, { aiPoint: pointIndex })}>
                              {String(pointIndex + 1).padStart(2, "0")} · {point.title}
                            </Choice>
                          ))}
                        </div>
                      </div>
                    )}

                    {item.source === "custom" ? (
                      <TextAreaField
                        label="Own text"
                        rows={3}
                        value={item.body}
                        maxLength={L.body.max}
                        onChange={(event) => update(index, { body: event.target.value })}
                        onBlur={() => touch(`principles.${index}.body`)}
                        error={errorFor(`principles.${index}.body`)}
                        footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(item.body, L.body.max)}</span>}
                      />
                    ) : (
                      <div className="rounded-xl border border-dashed border-line-strong bg-paper-2/60 p-4">
                        <p className="text-[0.75rem] font-medium uppercase tracking-[0.1em] text-ink-faint">Linked text</p>
                        <p className="mt-2 text-[0.9375rem] leading-[1.6] text-ink">{linkedText}</p>
                        <p className="mt-3 text-[0.8125rem] text-ink-dim">
                          {missingAiPoint ? "That AI point no longer exists — showing the last saved text. " : ""}
                          Edit it in{" "}
                          <Link href={SOURCE_EDITORS[item.source].href} className="nx-underline text-brand-deep">
                            {SOURCE_EDITORS[item.source].name}
                          </Link>
                          .
                        </p>
                      </div>
                    )}
                  </ListRow>
                );
              })}
            </ol>
            <FieldError message={errorFor("principles")} />
            <AddButton
              onClick={() =>
                change((current) => ({ ...current, principles: [...current.principles, { title: "", source: "custom", aiPoint: 0, body: "" }] }))
              }
              disabled={values.principles.length >= L.principles.max}
              limit={`${L.principles.max} habits is the maximum`}
            >
              + Add habit
            </AddButton>
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Show on the About page"
          visibleHint="Visible to visitors."
          lastSaved={editor.lastSaved}
          summary={`${values.principles.length} habits · ${linkedCount} linked`}
          canRestore={!editor.isDefault}
          onRestore={editor.restoreDefaults}
        />
      </div>

      <PreviewPanel published={values.published}>
        <Principles
          eyebrow={values.eyebrow}
          lines={principlesHeadline(values.headline, values.principles.length)}
          items={values.principles.map((item) => ({ title: item.title || "Habit title", body: principleText(item, sources) }))}
        />
      </PreviewPanel>

      <SaveBar dirty={editor.dirty} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
