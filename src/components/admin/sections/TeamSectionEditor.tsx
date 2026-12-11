"use client";

import { TextAreaField, TextField } from "@/components/contact/Field";
import TeamExperience from "@/components/home/TeamExperience";
import PageHeader from "../PageHeader";
import TagInput from "../TagInput";
import { AdminLink } from "../ui";
import { AddButton, EditorPanel, ErrorSummary, FieldError, HeadingFields, ListRow, PreviewPanel, SaveBar, SideColumn, counter } from "./EditorKit";
import { moveItem, useSectionEditor } from "./useSectionEditor";
import { teamSectionDefaults, type TeamMember, type TeamSectionContent } from "@/data/team";
import { TEAM_SECTION_LIMITS as L, teamSectionSchema } from "@/lib/validation/admin";

export default function TeamSectionEditor({ initial, updatedAt }: { initial: TeamSectionContent; updatedAt: string | null }) {
  const editor = useSectionEditor({ section: "team", initial, defaults: teamSectionDefaults, schema: teamSectionSchema, updatedAt });
  const { values, change, patch, errorFor, touch } = editor;

  const updateMember = (index: number, next: Partial<TeamMember>) =>
    change((current) => ({ ...current, members: current.members.map((member, i) => (i === index ? { ...member, ...next } : member)) }));

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Home & About"
        title="Team"
        description="The people cards on the home and About pages. The team also appears in the data search engines and AI assistants read."
        actions={
          <AdminLink href="/about#team" external variant="secondary">
            View on About ↗
          </AdminLink>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="space-y-5">
          <ErrorSummary count={editor.errorCount} />

          <EditorPanel title="Heading" description="The label, headline and intro above the cards.">
            <HeadingFields values={values} onChange={patch} errorFor={errorFor} touch={touch} limits={L} />
            <TextAreaField
              label="Note under the cards"
              optional
              rows={2}
              value={values.note}
              maxLength={L.note.max}
              onChange={(event) => patch({ note: event.target.value })}
              onBlur={() => touch("note")}
              error={errorFor("note")}
              footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(values.note, L.note.max)}</span>}
            />
          </EditorPanel>

          <EditorPanel
            title="People"
            description="One flip card each. The front shows the photo, name, title, focus and short description; the back shows skills and LinkedIn."
          >
            <ol className="space-y-3">
              {values.members.map((member, index) => (
                <ListRow
                  key={index}
                  index={index}
                  count={values.members.length}
                  noun="Person"
                  canRemove={values.members.length > L.members.min}
                  animateIn={editor.mounted.current}
                  onMove={(to) => change((current) => ({ ...current, members: moveItem(current.members, index, to) }))}
                  onRemove={() => change((current) => ({ ...current, members: current.members.filter((_, i) => i !== index) }))}
                >
                  <div className="grid gap-4 md:grid-cols-2">
                    <TextField
                      label="Name"
                      value={member.name}
                      maxLength={L.name.max}
                      onChange={(event) => updateMember(index, { name: event.target.value })}
                      onBlur={() => touch(`members.${index}.name`)}
                      error={errorFor(`members.${index}.name`)}
                    />
                    <TextField
                      label="Job title"
                      optional
                      value={member.role}
                      maxLength={L.role.max}
                      onChange={(event) => updateMember(index, { role: event.target.value })}
                      onBlur={() => touch(`members.${index}.role`)}
                      error={errorFor(`members.${index}.role`)}
                      hint="Only a title the person has confirmed."
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:items-center">
                    <span className="relative flex h-[4.5rem] w-[4.5rem] items-center justify-center overflow-hidden rounded-full border border-dashed border-line-strong bg-paper-2 text-[0.75rem] text-ink-faint">
                      {/^https:\/\/|^\/(?!\/)/.test(member.photo) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={member.photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        "Photo"
                      )}
                    </span>
                    <TextField
                      label="Photo link"
                      optional
                      value={member.photo}
                      onChange={(event) => updateMember(index, { photo: event.target.value.trim() })}
                      onBlur={() => touch(`members.${index}.photo`)}
                      error={errorFor(`members.${index}.photo`)}
                      hint="https:// link to a square photo. Leave empty to show initials."
                    />
                  </div>
                  <TextField
                    label="Focus"
                    value={member.focus}
                    maxLength={L.focus.max}
                    onChange={(event) => updateMember(index, { focus: event.target.value })}
                    onBlur={() => touch(`members.${index}.focus`)}
                    error={errorFor(`members.${index}.focus`)}
                    hint="What they work on, e.g. Mobile & product engineering."
                  />
                  <TextAreaField
                    label="Short description"
                    optional
                    rows={2}
                    value={member.bio}
                    maxLength={L.bio.max}
                    onChange={(event) => updateMember(index, { bio: event.target.value })}
                    onBlur={() => touch(`members.${index}.bio`)}
                    error={errorFor(`members.${index}.bio`)}
                    footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(member.bio, L.bio.max)}</span>}
                    hint="Shown in full on the front of the card."
                  />
                  <TagInput
                    compact
                    label={`Skills for person ${index + 1}`}
                    tags={member.skills}
                    max={L.skills.max}
                    maxLength={L.skills.length}
                    onChange={(skills) => {
                      updateMember(index, { skills });
                      touch(`members.${index}.skills`);
                    }}
                    error={errorFor(`members.${index}.skills`)}
                  />
                  <TextField
                    label="LinkedIn profile"
                    optional
                    value={member.linkedin}
                    onChange={(event) => updateMember(index, { linkedin: event.target.value })}
                    onBlur={() => touch(`members.${index}.linkedin`)}
                    error={errorFor(`members.${index}.linkedin`)}
                    hint="https://www.linkedin.com/in/…"
                  />
                </ListRow>
              ))}
            </ol>
            <FieldError message={errorFor("members")} />
            <AddButton
              onClick={() =>
                change((current) => ({
                  ...current,
                  members: [...current.members, { name: "", role: "", focus: "", bio: "", skills: [], linkedin: "", photo: "" }],
                }))
              }
              disabled={values.members.length >= L.members.max}
              limit={`${L.members.max} people is the maximum`}
            >
              + Add person
            </AddButton>
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Show on the site"
          visibleHint="Visible on the home and About pages."
          lastSaved={editor.lastSaved}
          summary={`${values.members.length} ${values.members.length === 1 ? "person" : "people"} · hover a card in the preview to flip it`}
          canRestore={!editor.isDefault}
          onRestore={editor.restoreDefaults}
        />
      </div>

      <PreviewPanel published={values.published}>
        <TeamExperience content={values} />
      </PreviewPanel>

      <SaveBar dirty={editor.dirty} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
