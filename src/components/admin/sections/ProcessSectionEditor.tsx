"use client";

import { TextAreaField, TextField } from "@/components/contact/Field";
import Process from "@/components/home/Process";
import PageHeader from "../PageHeader";
import TagInput from "../TagInput";
import { AdminLink, Notice } from "../ui";
import {
  AddButton,
  EditorPanel,
  ErrorSummary,
  FieldError,
  HeadingFields,
  ListRow,
  PreviewPanel,
  SaveBar,
  SideColumn,
  counter,
} from "./EditorKit";
import { moveItem, useSectionEditor } from "./useSectionEditor";
import { processSectionDefaults, type ProcessSectionContent, type ProcessStage } from "@/data/process";
import { PROCESS_SECTION_LIMITS as L, processSectionSchema } from "@/lib/validation/admin";
import { numberWord } from "@/lib/utils";

export default function ProcessSectionEditor({ initial, updatedAt }: { initial: ProcessSectionContent; updatedAt: string | null }) {
  const editor = useSectionEditor({ section: "process", initial, defaults: processSectionDefaults, schema: processSectionSchema, updatedAt });
  const { values, change, patch, errorFor, touch } = editor;

  const updateStage = (index: number, next: Partial<ProcessStage>) =>
    change((current) => ({ ...current, stages: current.stages.map((stage, i) => (i === index ? { ...stage, ...next } : stage)) }));

  // The intro often names the number of stages ("Five stages…") — flag it when the count changes.
  const countWord = numberWord(values.stages.length).toLowerCase();
  const introMentionsOtherCount =
    /\b(two|three|four|five|six|seven|eight|nine|ten)\s+stages\b/i.test(values.description) &&
    !new RegExp(`\\b${countWord}\\s+stages\\b`, "i").test(values.description);

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Home page"
        title="How we work"
        description="The delivery stages. They show on the home page, as the process track on the Services page, and in the stage counts on About and Services."
        actions={
          <AdminLink href="/services#process" external variant="secondary">
            View on Services ↗
          </AdminLink>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="space-y-5">
          <ErrorSummary count={editor.errorCount} />

          <EditorPanel
            title="Heading"
            description="The sticky column on the home page. The label and headline also sit above the process track on the Services page."
          >
            <HeadingFields values={values} onChange={patch} errorFor={errorFor} touch={touch} limits={L} />
            {introMentionsOtherCount && (
              <Notice tone="warning">
                The intro mentions a different number of stages — you now have {countWord}.
              </Notice>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Button text"
                value={values.ctaLabel}
                maxLength={L.ctaLabel.max}
                onChange={(event) => patch({ ctaLabel: event.target.value })}
                onBlur={() => touch("ctaLabel")}
                error={errorFor("ctaLabel")}
                hint={counter(values.ctaLabel, L.ctaLabel.max)}
              />
              <TextField
                label="Button link"
                value={values.ctaHref}
                onChange={(event) => patch({ ctaHref: event.target.value })}
                onBlur={() => touch("ctaHref")}
                error={errorFor("ctaHref")}
                hint="A page like /contact or a full https:// link."
              />
            </div>
          </EditorPanel>

          <EditorPanel title="Stages" description="Numbered in this order. Deliverables appear as chips under each stage.">
            <ol className="space-y-3">
              {values.stages.map((stage, index) => (
                <ListRow
                  key={index}
                  index={index}
                  count={values.stages.length}
                  noun="Stage"
                  canRemove={values.stages.length > L.stages.min}
                  animateIn={editor.mounted.current}
                  onMove={(to) => change((current) => ({ ...current, stages: moveItem(current.stages, index, to) }))}
                  onRemove={() => change((current) => ({ ...current, stages: current.stages.filter((_, i) => i !== index) }))}
                >
                  <TextField
                    label="Stage name"
                    value={stage.title}
                    maxLength={L.stageTitle.max}
                    onChange={(event) => updateStage(index, { title: event.target.value })}
                    onBlur={() => touch(`stages.${index}.title`)}
                    error={errorFor(`stages.${index}.title`)}
                  />
                  <TextAreaField
                    label="Description"
                    rows={2}
                    value={stage.description}
                    maxLength={L.stageDescription.max}
                    onChange={(event) => updateStage(index, { description: event.target.value })}
                    onBlur={() => touch(`stages.${index}.description`)}
                    error={errorFor(`stages.${index}.description`)}
                    footer={
                      <span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(stage.description, L.stageDescription.max)}</span>
                    }
                  />
                  <TagInput
                    compact
                    label={`Deliverables for stage ${index + 1}`}
                    tags={stage.deliverables}
                    max={L.deliverables.max}
                    maxLength={L.deliverables.length}
                    onChange={(deliverables) => {
                      updateStage(index, { deliverables });
                      touch(`stages.${index}.deliverables`);
                    }}
                    error={errorFor(`stages.${index}.deliverables`)}
                  />
                </ListRow>
              ))}
            </ol>
            <FieldError message={errorFor("stages")} />
            <AddButton
              onClick={() =>
                change((current) => ({ ...current, stages: [...current.stages, { title: "", description: "", deliverables: [] }] }))
              }
              disabled={values.stages.length >= L.stages.max}
              limit={`${L.stages.max} stages is the maximum`}
            >
              + Add stage
            </AddButton>
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Show on the home page"
          visibleHint="Visible to visitors. The Services page track always shows the stages."
          lastSaved={editor.lastSaved}
          summary={`${values.stages.length} stages`}
          canRestore={!editor.isDefault}
          onRestore={editor.restoreDefaults}
        />
      </div>

      <PreviewPanel published={values.published}>
        <Process content={values} />
      </PreviewPanel>

      <SaveBar dirty={editor.dirty} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
