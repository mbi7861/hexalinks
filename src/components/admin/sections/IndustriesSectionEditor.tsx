"use client";

import { TextField } from "@/components/contact/Field";
import Industries, { splitRings } from "@/components/home/Industries";
import IndustryGlyph from "@/components/home/IndustryGlyph";
import PageHeader from "../PageHeader";
import TagInput from "../TagInput";
import { AdminLink } from "../ui";
import { AddButton, EditorPanel, ErrorSummary, FieldError, HeadingFields, ListRow, PreviewPanel, SaveBar, SideColumn } from "./EditorKit";
import { moveItem, useSectionEditor } from "./useSectionEditor";
import {
  INDUSTRY_ICONS,
  INDUSTRY_ICON_LABELS,
  industriesSectionDefaults,
  type IndustriesSectionContent,
  type Industry,
  type IndustryIcon,
} from "@/data/industries";
import { INDUSTRIES_SECTION_LIMITS as L, industriesSectionSchema } from "@/lib/validation/admin";
import { cn } from "@/lib/utils";

function IconPicker({ value, onChange, label }: { value: IndustryIcon; onChange: (icon: IndustryIcon) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {INDUSTRY_ICONS.map((icon) => {
        const selected = icon === value;
        return (
          <button
            key={icon}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={INDUSTRY_ICON_LABELS[icon]}
            title={INDUSTRY_ICON_LABELS[icon]}
            onClick={() => onChange(icon)}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl border bg-white px-1 py-2 transition-all duration-300 ease-out-expo",
              selected
                ? "border-brand text-brand shadow-[0_10px_24px_-16px_rgba(229,27,35,0.9)] ring-2 ring-brand/20"
                : "border-line text-ink-faint hover:border-line-strong hover:text-ink"
            )}
          >
            <IndustryGlyph icon={icon} size={26} strokeWidth={1.7} animate={false} />
            <span className="text-[0.625rem] font-medium uppercase tracking-[0.06em]">{INDUSTRY_ICON_LABELS[icon]}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function IndustriesSectionEditor({ initial, updatedAt }: { initial: IndustriesSectionContent; updatedAt: string | null }) {
  const editor = useSectionEditor({
    section: "industries",
    initial,
    defaults: industriesSectionDefaults,
    schema: industriesSectionSchema,
    updatedAt,
  });
  const { values, change, patch, errorFor, touch } = editor;

  const updateIndustry = (index: number, next: Partial<Industry>) =>
    change((current) => ({
      ...current,
      industries: current.industries.map((industry, i) => (i === index ? { ...industry, ...next } : industry)),
    }));

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Home page"
        title="Industries"
        description="The sectors you build for. They show on the home and Services pages, in the counts on About and Services, and in the data search engines read."
        actions={
          <AdminLink href="/#industries" external variant="secondary">
            View on site ↗
          </AdminLink>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="space-y-5">
          <ErrorSummary count={editor.errorCount} />

          <EditorPanel title="Heading" description="The label, headline and intro above the sector cards.">
            <HeadingFields values={values} onChange={patch} errorFor={errorFor} touch={touch} limits={L} />
          </EditorPanel>

          <EditorPanel title="Sectors" description="Each sector orbits the Hexalinks mark, numbered in this order. Pick an icon and add what building for the sector involves.">
            <ol className="space-y-3">
              {values.industries.map((industry, index) => (
                <ListRow
                  key={index}
                  index={index}
                  count={values.industries.length}
                  noun="Sector"
                  canRemove={values.industries.length > L.industries.min}
                  animateIn={editor.mounted.current}
                  onMove={(to) => change((current) => ({ ...current, industries: moveItem(current.industries, index, to) }))}
                  onRemove={() =>
                    change((current) => ({ ...current, industries: current.industries.filter((_, i) => i !== index) }))
                  }
                >
                  <TextField
                    label="Sector name"
                    value={industry.name}
                    maxLength={L.name.max}
                    onChange={(event) => updateIndustry(index, { name: event.target.value })}
                    onBlur={() => touch(`industries.${index}.name`)}
                    error={errorFor(`industries.${index}.name`)}
                  />
                  <div>
                    <p className="mb-2 text-[0.8125rem] font-medium text-ink-dim">Icon</p>
                    <IconPicker
                      label={`Icon for sector ${index + 1}`}
                      value={industry.icon}
                      onChange={(icon) => updateIndustry(index, { icon })}
                    />
                  </div>
                  <TagInput
                    compact
                    label={`Focus areas for sector ${index + 1}`}
                    tags={industry.focus}
                    max={L.focus.max}
                    maxLength={L.focus.length}
                    onChange={(focus) => {
                      updateIndustry(index, { focus });
                      touch(`industries.${index}.focus`);
                    }}
                    error={errorFor(`industries.${index}.focus`)}
                  />
                </ListRow>
              ))}
            </ol>
            <FieldError message={errorFor("industries")} />
            <AddButton
              onClick={() =>
                change((current) => ({ ...current, industries: [...current.industries, { name: "", icon: "services", focus: [] }] }))
              }
              disabled={values.industries.length >= L.industries.max}
              limit={`${L.industries.max} sectors is the maximum`}
            >
              + Add sector
            </AddButton>
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Show on the site"
          visibleHint="Visible on the home and Services pages."
          lastSaved={editor.lastSaved}
          summary={
            splitRings(values.industries.length).length === 2
              ? `${values.industries.length} sectors · ${splitRings(values.industries.length).join(" on the inner ring, ")} on the outer`
              : `${values.industries.length} sectors on one ring`
          }
          canRestore={!editor.isDefault}
          onRestore={editor.restoreDefaults}
        />
      </div>

      <PreviewPanel published={values.published}>
        <Industries content={values} />
      </PreviewPanel>

      <SaveBar dirty={editor.dirty} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
