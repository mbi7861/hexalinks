"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { z } from "zod";
import { useToast } from "../Toaster";
import { saveSectionAction } from "@/app/admin/actions/sections";
import type { SectionKey } from "@/lib/sections";
import { issueMap, type ActionResult } from "@/lib/validation/admin";

interface SectionBase {
  published: boolean;
}

/** Page sections show two headline inputs (the second may stay empty); other forms pass through. */
const withTwoLines = <T extends SectionBase>(content: T): T => {
  const headline = (content as { headline?: unknown }).headline;
  return Array.isArray(headline) ? { ...content, headline: [headline[0] ?? "", headline[1] ?? ""] } : content;
};

export const moveItem = <T,>(list: T[], from: number, to: number): T[] => {
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/**
 * Form state for one editable page section: dirty tracking, zod validation with
 * nested error paths, save through the server action, ⌘/Ctrl+S, and a warning
 * before leaving with unsaved changes.
 */
export function useSectionEditor<T extends SectionBase>({
  section,
  initial,
  defaults,
  schema,
  updatedAt,
  submit,
  onSaved,
}: {
  /** Page section to save to; omit when `submit` is given. */
  section?: SectionKey;
  initial: T;
  defaults: T;
  schema: z.ZodType<T>;
  updatedAt: string | null;
  /** Custom save (e.g. projects); defaults to the section action. */
  submit?: (values: T) => Promise<ActionResult<{ updatedAt: string }>>;
  /** Called with the action's data after a successful save. */
  onSaved?: (data: { updatedAt: string } | undefined) => void;
}) {
  const { toast } = useToast();
  const [values, setValues] = useState<T>(() => withTwoLines(initial));
  const [saved, setSaved] = useState<T>(() => withTwoLines(initial));
  const [lastSaved, setLastSaved] = useState(updatedAt);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  // List rows added after the first render animate in; the initial rows don't.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved]);
  const isDefault = useMemo(() => JSON.stringify(values) === JSON.stringify(withTwoLines(defaults)), [values, defaults]);
  const parsed = useMemo(() => schema.safeParse(values), [schema, values]);
  const clientErrors = useMemo(() => (parsed.success ? {} : issueMap(parsed.error)), [parsed]);

  const errorFor = (path: string) => serverErrors[path] ?? (submitted || touched[path] ? clientErrors[path] : undefined);
  const touch = (path: string) => setTouched((current) => ({ ...current, [path]: true }));

  const change = useCallback((next: (current: T) => T) => {
    setValues(next);
    setServerErrors({});
  }, []);
  const patch = useCallback((partial: Partial<T>) => change((current) => ({ ...current, ...partial })), [change]);

  const save = useCallback(() => {
    setSubmitted(true);
    if (!parsed.success) {
      toast({ tone: "error", title: "Some fields need attention", description: "They're highlighted in the form." });
      return;
    }
    startTransition(async () => {
      const result = submit ? await submit(values) : section ? await saveSectionAction(section, values) : null;
      if (!result) return;
      if (!result.ok) {
        setServerErrors(result.errors ?? {});
        toast({ tone: "error", title: "Not saved", description: result.message });
        return;
      }
      setSaved(values);
      setLastSaved(result.data?.updatedAt ?? new Date().toISOString());
      toast({ tone: "success", title: result.message ?? "Saved" });
      onSaved?.(result.data);
    });
  }, [onSaved, parsed.success, section, submit, toast, values]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty && !isPending) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, isPending, save]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  return {
    values,
    change,
    patch,
    errorFor,
    touch,
    dirty,
    isDefault,
    isPending,
    save,
    discard: () => setValues(saved),
    /** Replace the form values (e.g. auto-filling a slug). */
    setValues: change,
    restoreDefaults: () => change(() => withTwoLines(defaults)),
    lastSaved,
    errorCount: submitted ? Object.keys(clientErrors).length : 0,
    /** Read during render: true once the editor has mounted. */
    mounted,
  };
}
