"use client";

import { TextAreaField, TextField } from "@/components/contact/Field";
import AiSection from "@/components/home/AiSection";
import PageHeader from "../PageHeader";
import TagInput from "../TagInput";
import { AdminLink } from "../ui";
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
import { aiSectionDefaults, type AiPoint, type AiSectionContent, type AiWorkflowStep } from "@/data/ai-section";
import { AI_SECTION_LIMITS as L, aiSectionSchema } from "@/lib/validation/admin";

export default function AiSectionEditor({ initial, updatedAt }: { initial: AiSectionContent; updatedAt: string | null }) {
  const editor = useSectionEditor({ section: "ai", initial, defaults: aiSectionDefaults, schema: aiSectionSchema, updatedAt });
  const { values, change, patch, errorFor, touch } = editor;

  const updateStep = (index: number, next: Partial<AiWorkflowStep>) =>
    change((current) => ({ ...current, steps: current.steps.map((step, i) => (i === index ? { ...step, ...next } : step)) }));
  const updatePoint = (index: number, next: Partial<AiPoint>) =>
    change((current) => ({ ...current, points: current.points.map((point, i) => (i === index ? { ...point, ...next } : point)) }));

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Home page"
        title="Why Hexalinks"
        description="The “Why Hexalinks” block on the home page: heading, “life of a load” card and numbered points. Changes go live when you save."
        actions={
          <AdminLink href="/#ai" external variant="secondary">
            View on site ↗
          </AdminLink>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="space-y-5">
          <ErrorSummary count={editor.errorCount} />

          <EditorPanel title="Heading" description="The label, headline and intro at the top of the section.">
            <HeadingFields values={values} onChange={patch} errorFor={errorFor} touch={touch} limits={L} />
          </EditorPanel>

          <EditorPanel title="Workflow card" description="The card with the numbered steps. Each step has a name and short labels under it.">
            <TextField
              label="Card label"
              value={values.workflowLabel}
              maxLength={L.workflowLabel.max}
              onChange={(event) => patch({ workflowLabel: event.target.value })}
              onBlur={() => touch("workflowLabel")}
              error={errorFor("workflowLabel")}
              hint={counter(values.workflowLabel, L.workflowLabel.max)}
            />
            <ol className="space-y-3">
              {values.steps.map((step, index) => (
                <ListRow
                  key={index}
                  index={index}
                  count={values.steps.length}
                  noun="Step"
                  canRemove={values.steps.length > L.steps.min}
                  animateIn={editor.mounted.current}
                  onMove={(to) => change((current) => ({ ...current, steps: moveItem(current.steps, index, to) }))}
                  onRemove={() => change((current) => ({ ...current, steps: current.steps.filter((_, i) => i !== index) }))}
                >
                  <TextField
                    label="Step name"
                    value={step.title}
                    maxLength={L.stepTitle.max}
                    onChange={(event) => updateStep(index, { title: event.target.value })}
                    onBlur={() => touch(`steps.${index}.title`)}
                    error={errorFor(`steps.${index}.title`)}
                  />
                  <TagInput
                    compact
                    label={`Labels for step ${index + 1}`}
                    tags={step.details}
                    max={L.stepDetails.max}
                    maxLength={L.stepDetails.length}
                    onChange={(details) => updateStep(index, { details })}
                    error={errorFor(`steps.${index}.details`)}
                  />
                </ListRow>
              ))}
            </ol>
            <FieldError message={errorFor("steps")} />
            <AddButton
              onClick={() => change((current) => ({ ...current, steps: [...current.steps, { title: "", details: [] }] }))}
              disabled={values.steps.length >= L.steps.max}
              limit={`${L.steps.max} steps is the maximum`}
            >
              + Add step
            </AddButton>
            <TextAreaField
              label="Note under the steps"
              optional
              rows={2}
              value={values.footnote}
              maxLength={L.footnote.max}
              onChange={(event) => patch({ footnote: event.target.value })}
              onBlur={() => touch("footnote")}
              error={errorFor("footnote")}
              footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(values.footnote, L.footnote.max)}</span>}
            />
          </EditorPanel>

          <EditorPanel title="Points" description="The numbered list beside the card. Numbers follow the order here.">
            <ol className="space-y-3">
              {values.points.map((point, index) => (
                <ListRow
                  key={index}
                  index={index}
                  count={values.points.length}
                  noun="Point"
                  canRemove={values.points.length > L.points.min}
                  animateIn={editor.mounted.current}
                  onMove={(to) => change((current) => ({ ...current, points: moveItem(current.points, index, to) }))}
                  onRemove={() => change((current) => ({ ...current, points: current.points.filter((_, i) => i !== index) }))}
                >
                  <TextField
                    label="Title"
                    value={point.title}
                    maxLength={L.pointTitle.max}
                    onChange={(event) => updatePoint(index, { title: event.target.value })}
                    onBlur={() => touch(`points.${index}.title`)}
                    error={errorFor(`points.${index}.title`)}
                  />
                  <TextAreaField
                    label="Description"
                    rows={2}
                    value={point.body}
                    maxLength={L.pointBody.max}
                    onChange={(event) => updatePoint(index, { body: event.target.value })}
                    onBlur={() => touch(`points.${index}.body`)}
                    error={errorFor(`points.${index}.body`)}
                    footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(point.body, L.pointBody.max)}</span>}
                  />
                </ListRow>
              ))}
            </ol>
            <FieldError message={errorFor("points")} />
            <AddButton
              onClick={() => change((current) => ({ ...current, points: [...current.points, { title: "", body: "" }] }))}
              disabled={values.points.length >= L.points.max}
              limit={`${L.points.max} points is the maximum`}
            >
              + Add point
            </AddButton>
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Show on the home page"
          visibleHint="Visible to visitors."
          lastSaved={editor.lastSaved}
          summary={`${values.steps.length} steps · ${values.points.length} points`}
          canRestore={!editor.isDefault}
          onRestore={editor.restoreDefaults}
        />
      </div>

      <PreviewPanel published={values.published}>
        <AiSection content={values} />
      </PreviewPanel>

      <SaveBar dirty={editor.dirty} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
