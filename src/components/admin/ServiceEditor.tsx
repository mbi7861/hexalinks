"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { TextAreaField, TextField } from "@/components/contact/Field";
import ServiceGlyph from "@/components/home/ServiceGlyph";
import { ServiceCard } from "@/components/home/Services";
import PageHeader from "./PageHeader";
import TagInput from "./TagInput";
import { useToast } from "./Toaster";
import { AdminButton, AdminLink, GlassPanel, Notice, Switch } from "./ui";
import { saveServiceAction } from "@/app/admin/actions/services";
import { GLYPH_LABELS, OFFERING_GLYPHS, type OfferingGlyph } from "@/data/offerings";
import { SERVICE_LIMITS, fieldErrors, serviceInputSchema, type ServiceInput } from "@/lib/validation/admin";
import { cn } from "@/lib/utils";

/* ─────────────────────────────────── Glyph picker ─────────────────────────── */

function GlyphPicker({ value, onChange }: { value: OfferingGlyph; onChange: (glyph: OfferingGlyph) => void }) {
  return (
    <div role="radiogroup" aria-label="Card icon" className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
      {OFFERING_GLYPHS.map((glyph) => {
        const selected = glyph === value;
        return (
          <button
            key={glyph}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(glyph)}
            className={cn(
              "group flex flex-col items-center gap-2 rounded-2xl border bg-white px-2 py-3.5 transition-all duration-300 ease-out-expo",
              selected
                ? "border-brand text-brand shadow-[0_12px_30px_-16px_rgba(229,27,35,0.9)] ring-2 ring-brand/25"
                : "border-line text-ink-faint hover:-translate-y-0.5 hover:border-line-strong hover:text-ink"
            )}
          >
            {/* key remounts the glyph so its draw-in animation replays on select */}
            <ServiceGlyph key={selected ? `${glyph}-on` : glyph} glyph={glyph} />
            <span className="text-[0.6875rem] font-medium uppercase tracking-[0.08em]">{GLYPH_LABELS[glyph]}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────────────────────────────────── Editor ─────────────────────────────── */

export default function ServiceEditor({
  id,
  initial,
  position,
}: {
  id: string | null;
  initial: ServiceInput;
  /** 1-based position on the site, for the preview's index number. */
  position: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [values, setValues] = useState<ServiceInput>(initial);
  const [saved, setSaved] = useState<ServiceInput>(initial);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isPending, startTransition] = useTransition();

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved]);
  const parsed = useMemo(() => serviceInputSchema.safeParse(values), [values]);
  const clientErrors = parsed.success ? {} : fieldErrors(parsed.error);
  const errorFor = (field: keyof ServiceInput) =>
    serverErrors[field] ?? (submitted || touched[field] ? clientErrors[field] : undefined);

  const update = <K extends keyof ServiceInput>(field: K, value: ServiceInput[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setServerErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };
  const touch = (field: keyof ServiceInput) => setTouched((current) => ({ ...current, [field]: true }));

  const save = useCallback(() => {
    setSubmitted(true);
    setFormError("");
    if (!parsed.success) {
      toast({ tone: "error", title: "Some fields need attention" });
      return;
    }
    startTransition(async () => {
      const result = await saveServiceAction(id, values);
      if (!result.ok) {
        setServerErrors(result.errors ?? {});
        setFormError(result.message);
        toast({ tone: "error", title: "Not saved", description: result.message });
        return;
      }
      setSaved(values);
      toast({ tone: "success", title: result.message ?? "Saved" });
      if (!id) {
        router.push("/admin/services");
      }
      router.refresh();
    });
  }, [id, parsed.success, router, toast, values]);

  // ⌘/Ctrl + S saves.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty && !isPending) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, isPending, save]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const preview = {
    index: String(position).padStart(2, "0"),
    title: values.title.trim() || "Service title",
    description: values.description.trim() || "The description appears here as you type.",
    glyph: values.glyph,
    tags: values.tags.length ? values.tags : ["Tag"],
  };

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow={id ? "Edit service" : "New service"}
        title={id ? initial.title || "Edit service" : "Create a service"}
        description="Fill in the card on the left — the preview on the right is the exact component used on the site."
        actions={
          <>
            <Link href="/admin/services" className="nx-underline self-center text-[0.875rem] text-ink-dim hover:text-ink">
              ← All services
            </Link>
            {id && (
              <AdminLink href={`/admin/services/${id}/service-page`} variant="secondary">
                Service page →
              </AdminLink>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
        {/* ---------- Form ---------- */}
        <GlassPanel className="space-y-7 p-5 md:p-7">
          {formError && <Notice tone="error">{formError}</Notice>}

          <div className="space-y-5">
            <TextField
              label="Title"
              value={values.title}
              maxLength={SERVICE_LIMITS.title.max}
              onChange={(event) => update("title", event.target.value)}
              onBlur={() => touch("title")}
              error={errorFor("title")}
              hint={`${values.title.trim().length}/${SERVICE_LIMITS.title.max} characters`}
            />
            <TextAreaField
              label="Description"
              value={values.description}
              maxLength={SERVICE_LIMITS.description.max}
              rows={4}
              onChange={(event) => update("description", event.target.value)}
              onBlur={() => touch("description")}
              error={errorFor("description")}
              footer={
                <span
                  className={cn(
                    "text-[0.8125rem] tabular-nums",
                    values.description.trim().length < SERVICE_LIMITS.description.min ? "text-ink-faint" : "text-emerald-600"
                  )}
                >
                  {values.description.trim().length}/{SERVICE_LIMITS.description.max}
                </span>
              }
            />
          </div>

          <fieldset>
            <legend className="mb-3 text-[0.875rem] font-medium text-ink">Icon</legend>
            <GlyphPicker value={values.glyph} onChange={(glyph) => update("glyph", glyph)} />
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-[0.875rem] font-medium text-ink">Tags</legend>
            <TagInput
              max={SERVICE_LIMITS.tags.max}
              maxLength={SERVICE_LIMITS.tags.length}
              tags={values.tags}
              onChange={(tags) => {
                update("tags", tags);
                touch("tags");
              }}
              error={errorFor("tags")}
            />
          </fieldset>

          <TextField
            label="Link"
            optional
            value={values.href}
            onChange={(event) => update("href", event.target.value)}
            onBlur={() => touch("href")}
            error={errorFor("href")}
            hint="Leave empty and the card opens this service on the Services page. Or point it somewhere else, e.g. /contact."
          />

          <div className="flex items-center justify-between gap-6 rounded-2xl border border-line bg-white/80 p-4">
            <div>
              <p className="text-[0.9375rem] font-medium text-ink">Show on the site</p>
              <p className="mt-0.5 text-[0.8125rem] text-ink-dim">
                {values.published ? "Visible on the home and Services pages." : "Saved as hidden — only admins see it."}
              </p>
            </div>
            <Switch checked={values.published} onChange={(next) => update("published", next)} label="Show on the site" />
          </div>
        </GlassPanel>

        {/* ---------- Live preview ---------- */}
        <div className="lg:sticky lg:top-8 lg:self-start">
          <GlassPanel className="p-4 md:p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-eyebrow uppercase text-ink-faint">Live preview</p>
              <span className={cn("text-[0.75rem] font-medium", values.published ? "text-emerald-600" : "text-amber-600")}>
                {values.published ? "Will be live" : "Hidden"}
              </span>
            </div>
            <div className={cn("rounded-[1.5rem] bg-white p-3 transition-opacity duration-500", !values.published && "opacity-60")}>
              <ServiceCard key={values.glyph} offering={preview} linked={false} />
            </div>
            <p className="mt-4 text-[0.8125rem] leading-[1.55] text-ink-dim">
              Hover the card to see its interaction. On the Services page the same content appears as a full-width panel.
            </p>
          </GlassPanel>
        </div>
      </div>

      {/* ---------- Save bar ---------- */}
      <div className="fixed inset-x-3 bottom-3 z-40 lg:left-[19.5rem] lg:right-8">
        <div className="nx-glass-strong mx-auto flex max-w-[1180px] items-center justify-between gap-4 rounded-2xl px-4 py-3 md:px-5">
          <p className="flex items-center gap-2.5 text-[0.875rem] text-ink-dim">
            <span
              aria-hidden="true"
              className={cn("h-2 w-2 rounded-full transition-colors duration-300", dirty ? "bg-amber-500" : "bg-emerald-500")}
            />
            {dirty ? "Unsaved changes" : id ? "All changes saved" : "Not saved yet"}
            <span className="hidden text-ink-faint md:inline">· ⌘S to save</span>
          </p>
          <div className="flex items-center gap-2">
            {dirty && id && (
              <AdminButton variant="ghost" size="sm" onClick={() => setValues(saved)} disabled={isPending}>
                Discard
              </AdminButton>
            )}
            <AdminButton onClick={save} loading={isPending} disabled={!dirty && Boolean(id)}>
              {id ? "Save changes" : "Create service"}
            </AdminButton>
          </div>
        </div>
      </div>
    </div>
  );
}
