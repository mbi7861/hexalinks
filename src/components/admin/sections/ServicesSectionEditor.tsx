"use client";

import Link from "next/link";
import { TextField } from "@/components/contact/Field";
import Services from "@/components/home/Services";
import PageHeader from "../PageHeader";
import { AdminLink } from "../ui";
import { EditorPanel, ErrorSummary, HeadingFields, PreviewPanel, SaveBar, SideColumn, counter } from "./EditorKit";
import { useSectionEditor } from "./useSectionEditor";
import { servicesSectionDefaults, type Offering, type ServicesSectionContent } from "@/data/offerings";
import { SERVICES_SECTION_LIMITS as L, servicesSectionSchema } from "@/lib/validation/admin";

export default function ServicesSectionEditor({
  initial,
  updatedAt,
  offerings,
}: {
  initial: ServicesSectionContent;
  updatedAt: string | null;
  /** The live service cards, for the preview. */
  offerings: Offering[];
}) {
  const editor = useSectionEditor({ section: "services", initial, defaults: servicesSectionDefaults, schema: servicesSectionSchema, updatedAt });
  const { values, patch, errorFor, touch } = editor;

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Services"
        title="Services heading"
        description="The heading above the service cards — “What we do” on the home page and “Disciplines” on the Services page. The cards themselves are edited under Services."
        actions={
          <>
            <Link href="/admin/services" className="nx-underline self-center text-[0.875rem] text-ink-dim hover:text-ink">
              ← All services
            </Link>
            <AdminLink href="/services#disciplines" external variant="secondary">
              View on Services ↗
            </AdminLink>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="space-y-5">
          <ErrorSummary count={editor.errorCount} />

          <EditorPanel title="Heading" description="Both pages share the headline and intro; each has its own label.">
            <HeadingFields
              values={values}
              onChange={patch}
              errorFor={errorFor}
              touch={touch}
              limits={L}
              eyebrowLabel="Label on the home page"
              eyebrowHint="Above the headline on the home page"
            />
            <TextField
              label="Label on the Services page"
              value={values.pageEyebrow}
              maxLength={L.eyebrow.max}
              onChange={(event) => patch({ pageEyebrow: event.target.value })}
              onBlur={() => touch("pageEyebrow")}
              error={errorFor("pageEyebrow")}
              hint={`Above the headline on the Services page · ${counter(values.pageEyebrow, L.eyebrow.max)}`}
            />
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Show on the home page"
          visibleHint="The “What we do” section is visible. The Services page always shows its cards."
          lastSaved={editor.lastSaved}
          summary={`${offerings.length} service cards live`}
          canRestore={!editor.isDefault}
          onRestore={editor.restoreDefaults}
        />
      </div>

      <PreviewPanel published={values.published}>
        <Services offerings={offerings} heading={values} />
      </PreviewPanel>

      <SaveBar dirty={editor.dirty} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
