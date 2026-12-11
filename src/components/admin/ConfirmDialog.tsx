"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { AdminButton } from "./ui";
import { gsap } from "@/lib/gsap";

/** Modal confirmation for destructive actions. Escape or the backdrop cancels. */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (!open || !panelRef.current) return;
    gsap.fromTo(panelRef.current, { y: 24, scale: 0.96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: "nx.expo" });
    cancelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center p-4">
      <div aria-hidden="true" className="absolute inset-0 bg-ink/25 backdrop-blur-md" onClick={() => !loading && onCancel()} />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="nx-glass-strong relative w-full max-w-md rounded-[1.5rem] p-6 md:p-7"
      >
        <h2 id="confirm-title" className="text-[1.25rem] font-medium tracking-[-0.02em] text-ink">
          {title}
        </h2>
        <div className="mt-2 text-[0.9375rem] leading-[1.6] text-ink-dim">{description}</div>
        <div className="mt-7 flex justify-end gap-2.5">
          <AdminButton ref={cancelRef} variant="secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </AdminButton>
          <AdminButton variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}
