"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { TextAreaField, TextField } from "@/components/contact/Field";
import { AdminButton, GlassPanel, Notice, Switch, TimeAgo } from "../ui";
import type { MediaImage } from "@/data/portfolio";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { PROJECT_LIMITS } from "@/lib/validation/admin";
import { cn } from "@/lib/utils";

/** Shared building blocks for the page-section editors (AI, How we work, Industries). */

export const counter = (value: string, max: number) => `${value.trim().length}/${max}`;

export function EditorPanel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <GlassPanel className="p-5 md:p-7">
      <h2 className="text-[1.125rem] font-medium tracking-[-0.02em] text-ink">{title}</h2>
      <p className="mt-1 text-[0.875rem] text-ink-dim">{description}</p>
      <div className="mt-6 space-y-5">{children}</div>
    </GlassPanel>
  );
}

export function ErrorSummary({ count }: { count: number }) {
  if (count === 0) return null;
  return <Notice tone="error">{count === 1 ? "1 field needs" : `${count} fields need`} attention before saving.</Notice>;
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg text-[0.9375rem] text-ink-dim transition-colors duration-200 disabled:pointer-events-none disabled:opacity-30",
        danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-ink/[0.06] hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

/** One editable item in a list: number, move up/down, remove. Fades in when added. */
export function ListRow({
  index,
  count,
  noun,
  canRemove,
  animateIn,
  onMove,
  onRemove,
  children,
}: {
  index: number;
  count: number;
  noun: string;
  canRemove: boolean;
  animateIn: boolean;
  onMove: (to: number) => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    if (animateIn && ref.current && !prefersReducedMotion()) {
      gsap.fromTo(ref.current, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "nx.expo" });
    }
    // Only when the row first mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const name = `${noun.toLowerCase()} ${index + 1}`;
  return (
    <li ref={ref} className="rounded-2xl border border-line bg-white/85 p-4 md:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5 text-[0.8125rem] font-medium text-ink-dim">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line-strong text-[0.6875rem] tabular-nums text-ink">
            {String(index + 1).padStart(2, "0")}
          </span>
          {noun} {index + 1}
        </span>
        <div className="flex items-center gap-0.5">
          <IconButton label={`Move ${name} up`} onClick={() => onMove(index - 1)} disabled={index === 0}>
            ↑
          </IconButton>
          <IconButton label={`Move ${name} down`} onClick={() => onMove(index + 1)} disabled={index === count - 1}>
            ↓
          </IconButton>
          <IconButton label={`Remove ${name}`} onClick={onRemove} disabled={!canRemove} danger>
            ✕
          </IconButton>
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </li>
  );
}

export function AddButton({ onClick, disabled, limit, children }: { onClick: () => void; disabled: boolean; limit: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line-strong bg-white/40 py-3.5 text-[0.875rem] font-medium text-brand-deep transition-colors duration-300 hover:border-brand/50 hover:bg-white/80 disabled:pointer-events-none disabled:text-ink-faint"
    >
      {disabled ? limit : children}
    </button>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-[0.8125rem] text-danger">
      {message}
    </p>
  );
}

const previewable = (src: string) => /^https:\/\/[^\s]+$/.test(src) || /^\/(?!\/)/.test(src);

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[0.8125rem] font-medium text-ink-dim">{label}</legend>
      <div role="radiogroup" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                "rounded-xl border bg-white px-3 py-2.5 text-left transition-all duration-300 ease-out-expo",
                selected ? "border-brand text-brand-deep ring-2 ring-brand/20" : "border-line text-ink-dim hover:border-line-strong hover:text-ink"
              )}
            >
              <span className="block text-[0.875rem] font-medium">{option.label}</span>
              {option.hint && <span className="mt-0.5 block text-[0.75rem] text-ink-faint">{option.hint}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Image link + description, with a live thumbnail. */
export function MediaField({
  label,
  hint,
  value,
  onChange,
  errorFor,
  touch,
  path,
  tall = false,
}: {
  label: string;
  hint?: string;
  value: MediaImage;
  onChange: (value: MediaImage) => void;
  errorFor: (path: string) => string | undefined;
  touch: (path: string) => void;
  path: string;
  tall?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border border-dashed border-line-strong bg-paper-2",
          tall ? "aspect-[9/16] w-[5.5rem] sm:w-auto" : "aspect-[4/3]"
        )}
      >
        {previewable(value.src) ? (
          <Image src={value.src} alt="" fill unoptimized sizes="120px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-[0.6875rem] text-ink-faint">No image</span>
        )}
      </div>
      <div className="space-y-3">
        <TextField
          label={label}
          value={value.src}
          onChange={(event) => onChange({ ...value, src: event.target.value.trim() })}
          onBlur={() => touch(`${path}.src`)}
          error={errorFor(`${path}.src`)}
          hint={hint ?? "https:// link to the image"}
        />
        <TextField
          label="Description (alt text)"
          value={value.alt}
          maxLength={PROJECT_LIMITS.alt.max}
          onChange={(event) => onChange({ ...value, alt: event.target.value })}
          onBlur={() => touch(`${path}.alt`)}
          error={errorFor(`${path}.alt`)}
          hint="What the image shows — read by screen readers and search engines."
        />
      </div>
    </div>
  );
}

interface HeadingValues {
  eyebrow: string;
  headline: string[];
  description?: string;
}

/** Label, two headline lines and the intro — the same on every section. */
export function HeadingFields({
  values,
  onChange,
  errorFor,
  touch,
  limits,
  descriptionRows = 3,
  eyebrowLabel = "Label",
  eyebrowHint = "Small caps above the headline",
  headlineHint,
}: {
  values: HeadingValues;
  onChange: (patch: Partial<HeadingValues>) => void;
  errorFor: (path: string) => string | undefined;
  touch: (path: string) => void;
  /** Omit `description` to hide the intro field. */
  limits: { eyebrow: { max: number }; headlineLine: { max: number }; description?: { max: number } };
  descriptionRows?: number;
  eyebrowLabel?: string;
  eyebrowHint?: string;
  /** Extra hint under the headline inputs. */
  headlineHint?: string;
}) {
  return (
    <>
      <TextField
        label={eyebrowLabel}
        value={values.eyebrow}
        maxLength={limits.eyebrow.max}
        onChange={(event) => onChange({ eyebrow: event.target.value })}
        onBlur={() => touch("eyebrow")}
        error={errorFor("eyebrow")}
        hint={`${eyebrowHint} · ${counter(values.eyebrow, limits.eyebrow.max)}`}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((line) => (
          <TextField
            key={line}
            label={`Headline — line ${line + 1}`}
            optional={line === 1}
            value={values.headline[line] ?? ""}
            maxLength={limits.headlineLine.max}
            onChange={(event) => {
              const next = [values.headline[0] ?? "", values.headline[1] ?? ""];
              next[line] = event.target.value;
              onChange({ headline: next });
            }}
            onBlur={() => touch(`headline.${line}`)}
            error={errorFor(`headline.${line}`)}
            hint={`${line === 0 && headlineHint ? `${headlineHint} · ` : ""}${counter(values.headline[line] ?? "", limits.headlineLine.max)}`}
          />
        ))}
      </div>
      {limits.description && values.description !== undefined && (
        <TextAreaField
          label="Intro"
          rows={descriptionRows}
          value={values.description}
          maxLength={limits.description.max}
          onChange={(event) => onChange({ description: event.target.value })}
          onBlur={() => touch("description")}
          error={errorFor("description")}
          footer={<span className="text-[0.8125rem] tabular-nums text-ink-faint">{counter(values.description, limits.description.max)}</span>}
        />
      )}
    </>
  );
}

/** Visibility switch + save status + restore, in the sticky side column. */
export function SideColumn({
  published,
  onPublishedChange,
  visibilityLabel,
  visibleHint,
  lastSaved,
  summary,
  canRestore,
  onRestore,
  children,
}: {
  published: boolean;
  onPublishedChange: (next: boolean) => void;
  visibilityLabel: string;
  visibleHint: string;
  lastSaved: string | null;
  summary: ReactNode;
  canRestore: boolean;
  onRestore: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="space-y-4 lg:sticky lg:top-8 lg:self-start">
      <GlassPanel className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[0.9375rem] font-medium text-ink">{visibilityLabel}</p>
            <p className="mt-0.5 text-[0.8125rem] text-ink-dim">{published ? visibleHint : "Hidden — saved, but not shown."}</p>
          </div>
          <Switch checked={published} onChange={onPublishedChange} label={visibilityLabel} />
        </div>
      </GlassPanel>

      <GlassPanel className="space-y-3 p-5 text-[0.8125rem] text-ink-dim">
        <p className="text-eyebrow uppercase text-ink-faint">Status</p>
        <p>
          {lastSaved ? (
            <>
              Last saved <TimeAgo iso={lastSaved} />.
            </>
          ) : (
            "Showing the original text — nothing saved yet."
          )}
        </p>
        <p>{summary}</p>
        {canRestore && (
          <button type="button" onClick={onRestore} className="nx-underline text-brand-deep">
            Restore the original text
          </button>
        )}
      </GlassPanel>
      {children}
    </div>
  );
}

export function PreviewPanel({ published, children }: { published: boolean; children: ReactNode }) {
  return (
    <GlassPanel className="mt-5 p-3 md:p-4">
      <div className="flex items-center justify-between px-2 pb-3 pt-1">
        <p className="text-eyebrow uppercase text-ink-faint">Live preview</p>
        <span className={cn("text-[0.75rem] font-medium", published ? "text-emerald-600" : "text-amber-600")}>
          {published ? "Will be live" : "Hidden on the site"}
        </span>
      </div>
      <div
        className={cn(
          "overflow-hidden rounded-[1.25rem] bg-paper transition-opacity duration-500 [--section-space:3rem]",
          !published && "opacity-60"
        )}
      >
        {children}
      </div>
    </GlassPanel>
  );
}

export function SaveBar({
  dirty,
  isPending,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  isPending: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="fixed inset-x-3 bottom-3 z-40 lg:left-[19.5rem] lg:right-8">
      <div className="nx-glass-strong mx-auto flex max-w-[1180px] items-center justify-between gap-4 rounded-2xl px-4 py-3 md:px-5">
        <p className="flex items-center gap-2.5 text-[0.875rem] text-ink-dim">
          <span
            aria-hidden="true"
            className={cn("h-2 w-2 rounded-full transition-colors duration-300", dirty ? "bg-amber-500" : "bg-emerald-500")}
          />
          {dirty ? "Unsaved changes" : "All changes saved"}
          <span className="hidden text-ink-faint md:inline">· ⌘S to save</span>
        </p>
        <div className="flex items-center gap-2">
          {dirty && (
            <AdminButton variant="ghost" size="sm" onClick={onDiscard} disabled={isPending}>
              Discard
            </AdminButton>
          )}
          <AdminButton onClick={onSave} loading={isPending} disabled={!dirty}>
            Save changes
          </AdminButton>
        </div>
      </div>
    </div>
  );
}
