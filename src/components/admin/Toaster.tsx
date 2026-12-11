"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Tone = "success" | "error" | "info";

interface Toast {
  id: number;
  tone: Tone;
  title: string;
  description?: string;
}

interface ToastApi {
  toast: (toast: Omit<Toast, "id">) => void;
}

const ToastContext = createContext<ToastApi>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const ICONS: Record<Tone, string> = { success: "✓", error: "!", info: "i" };

function ToastItem({ toast, onDone }: { toast: Toast; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const timeline = gsap
      .timeline({ onComplete: () => onDone(toast.id) })
      .fromTo(el, { y: 24, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: "nx.expo" })
      .fromTo(el.querySelector("[data-toast-bar]"), { scaleX: 1 }, { scaleX: 0, duration: 4.2, ease: "none" }, 0)
      .to(el, { y: 12, opacity: 0, duration: 0.35, ease: "power2.in" }, 4.2);
    const pause = () => timeline.pause();
    const resume = () => timeline.resume();
    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", resume);
    return () => {
      timeline.kill();
      el.removeEventListener("pointerenter", pause);
      el.removeEventListener("pointerleave", resume);
    };
  }, [toast.id, onDone]);

  return (
    <div
      ref={ref}
      role={toast.tone === "error" ? "alert" : "status"}
      className="nx-glass-strong pointer-events-auto relative w-[min(92vw,22rem)] overflow-hidden rounded-2xl px-4 py-3.5"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.75rem] font-semibold text-white",
            toast.tone === "success" && "bg-emerald-500",
            toast.tone === "error" && "bg-red-500",
            toast.tone === "info" && "bg-brand"
          )}
        >
          {ICONS[toast.tone]}
        </span>
        <div className="min-w-0">
          <p className="text-[0.875rem] font-medium text-ink">{toast.title}</p>
          {toast.description && <p className="mt-0.5 text-[0.8125rem] leading-[1.5] text-ink-dim">{toast.description}</p>}
        </div>
      </div>
      <span data-toast-bar aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brand-sweep" />
    </div>
  );
}

/** Stack of animated notifications, bottom-right. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  const toast = useCallback((next: Omit<Toast, "id">) => {
    counter.current += 1;
    const id = counter.current;
    setToasts((current) => [...current.slice(-3), { ...next, id }]);
  }, []);

  const remove = useCallback((id: number) => setToasts((current) => current.filter((item) => item.id !== id)), []);
  const api = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-5 right-5 z-[500] flex flex-col items-end gap-2.5">
        {toasts.map((item) => (
          <ToastItem key={item.id} toast={item} onDone={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
