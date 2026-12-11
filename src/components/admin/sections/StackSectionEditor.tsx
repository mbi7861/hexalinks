"use client";

import Link from "next/link";
import TechMarquee from "@/components/services/TechMarquee";
import PageHeader from "../PageHeader";
import TagInput from "../TagInput";
import { AdminLink, GlassPanel } from "../ui";
import { EditorPanel, ErrorSummary, PreviewPanel, SaveBar, SideColumn } from "./EditorKit";
import { useSectionEditor } from "./useSectionEditor";
import { stackSectionDefaults, type StackSectionContent } from "@/data/capabilities";
import { STACK_SECTION_LIMITS as L, stackSectionSchema } from "@/lib/validation/admin";

/** Where each number in the Services page header comes from. */
function HeaderNumbers({ technologies }: { technologies: number }) {
  const rows = [
    { term: "Disciplines", source: "Services shown on the site", href: "/admin/services" },
    { term: "Delivery stages", source: "Stages in How we work", href: "/admin/sections/process" },
    { term: "Industries", source: "Sectors in Industries", href: "/admin/sections/industries" },
    { term: "Core technologies", source: `Technologies below — ${String(technologies).padStart(2, "0")} now`, href: null },
  ];
  return (
    <GlassPanel className="p-5">
      <p className="text-eyebrow uppercase text-ink-faint">Services page header numbers</p>
      <p className="mt-1.5 text-[0.8125rem] leading-[1.55] text-ink-dim">These count themselves — change the list, the number follows.</p>
      <dl className="mt-4 divide-y divide-line text-[0.8125rem]">
        {rows.map((row) => (
          <div key={row.term} className="flex items-center justify-between gap-3 py-2.5">
            <dt className="font-medium text-ink">{row.term}</dt>
            <dd className="text-right text-ink-dim">
              {row.href ? (
                <Link href={row.href} className="nx-underline hover:text-brand-deep">
                  {row.source}
                </Link>
              ) : (
                row.source
              )}
            </dd>
          </div>
        ))}
      </dl>
    </GlassPanel>
  );
}

export default function StackSectionEditor({ initial, updatedAt }: { initial: StackSectionContent; updatedAt: string | null }) {
  const editor = useSectionEditor({ section: "stack", initial, defaults: stackSectionDefaults, schema: stackSectionSchema, updatedAt });
  const { values, patch, errorFor } = editor;

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Home & Services"
        title="Capabilities & technologies"
        description="What you do and what you build it with. Shown in the strip under the home hero, the scrolling rows on the Services page and the Services page header count."
        actions={
          <AdminLink href="/services" external variant="secondary">
            View on Services ↗
          </AdminLink>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="space-y-5">
          <ErrorSummary count={editor.errorCount} />

          <EditorPanel
            title="Capabilities"
            description="The moving strip under the home page hero and the top row on the Services page. Also tells search engines what the company knows about."
          >
            <TagInput
              label="Add a capability"
              tags={values.capabilities}
              max={L.capabilities.max}
              maxLength={L.capabilities.length}
              onChange={(capabilities) => patch({ capabilities })}
              error={errorFor("capabilities")}
            />
          </EditorPanel>

          <EditorPanel
            title="Technologies"
            description="The outlined row on the Services page. The number of technologies is the “Core technologies” count in the Services page header."
          >
            <TagInput
              label="Add a technology"
              tags={values.technologies}
              max={L.technologies.max}
              maxLength={L.technologies.length}
              onChange={(technologies) => patch({ technologies })}
              error={errorFor("technologies")}
            />
          </EditorPanel>
        </div>

        <SideColumn
          published={values.published}
          onPublishedChange={(published) => patch({ published })}
          visibilityLabel="Show the strips"
          visibleHint="Home capability strip and Services marquee are visible. The header count always shows."
          lastSaved={editor.lastSaved}
          summary={`${values.capabilities.length} capabilities · ${values.technologies.length} technologies`}
          canRestore={!editor.isDefault}
          onRestore={editor.restoreDefaults}
        >
          <HeaderNumbers technologies={values.technologies.length} />
        </SideColumn>
      </div>

      <PreviewPanel published={values.published}>
        <TechMarquee capabilities={values.capabilities} technologies={values.technologies} />
      </PreviewPanel>

      <SaveBar dirty={editor.dirty} isPending={editor.isPending} onSave={editor.save} onDiscard={editor.discard} />
    </div>
  );
}
