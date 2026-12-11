"use client";

import Link from "next/link";
import { forwardRef, useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ───────────────────────────────── Glass panel ────────────────────────────── */

export function GlassPanel({
  children,
  className,
  strong = false,
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  strong?: boolean;
  as?: "section" | "div" | "article" | "aside";
}) {
  return <Tag className={cn(strong ? "nx-glass-strong" : "nx-glass", "rounded-[1.4rem]", className)}>{children}</Tag>;
}

/* ─────────────────────────────────── Buttons ──────────────────────────────── */

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand-deep text-white shadow-[0_10px_30px_-12px_rgba(181,18,27,0.7)] hover:bg-brand focus-visible:bg-brand",
  secondary: "border border-line-strong bg-white/80 text-ink hover:border-ink/40 hover:bg-white",
  ghost: "text-ink-dim hover:bg-white/70 hover:text-ink",
  danger: "bg-danger text-white shadow-[0_10px_30px_-14px_rgba(255,107,107,0.9)] hover:brightness-95",
};

const sizes: Record<Size, string> = {
  sm: "h-9 gap-1.5 px-3.5 text-[0.8125rem]",
  md: "h-11 gap-2 px-5 text-[0.875rem]",
  lg: "h-12 gap-2.5 px-6 text-[0.9375rem]",
};

const base =
  "relative inline-flex select-none items-center justify-center rounded-full font-medium tracking-[-0.01em] transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-out-expo active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}

interface AdminButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const AdminButton = forwardRef<HTMLButtonElement, AdminButtonProps>(
  ({ variant = "primary", size = "md", loading = false, className, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  )
);
AdminButton.displayName = "AdminButton";

export function AdminLink({
  href,
  variant = "secondary",
  size = "md",
  className,
  children,
  external = false,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  external?: boolean;
}) {
  const classes = cn(base, variants[variant], sizes[size], className);
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
      {children}
    </a>
  ) : (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}

/* ─────────────────────────────── Badges + status ──────────────────────────── */

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "success" | "warning" | "brand" | "danger";
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "border-line bg-white/80 text-ink-dim",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-700",
    brand: "border-brand/25 bg-brand/10 text-brand-deep",
    danger: "border-red-200 bg-red-50 text-red-700",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.08em]",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusDot({ tone }: { tone: "success" | "danger" | "warning" }) {
  const colors = { success: "bg-emerald-500", danger: "bg-red-500", warning: "bg-amber-500" };
  return (
    <span aria-hidden="true" className="relative flex h-2 w-2">
      <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-50", colors[tone])} />
      <span className={cn("relative inline-flex h-2 w-2 rounded-full", colors[tone])} />
    </span>
  );
}

/* ─────────────────────────────────── Switch ───────────────────────────────── */

export function Switch({
  checked,
  onChange,
  label,
  disabled,
  size = "md",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  const track = size === "sm" ? "h-6 w-10" : "h-7 w-12";
  const knob = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const travel = size === "sm" ? "translate-x-4" : "translate-x-5";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full p-1 transition-colors duration-300 ease-out-expo disabled:opacity-50",
        track,
        checked ? "bg-brand-deep" : "bg-ink/15"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "rounded-full bg-white shadow-[0_2px_6px_rgba(36,36,36,0.25)] transition-transform duration-300 ease-out-expo",
          knob,
          checked ? travel : "translate-x-0"
        )}
      />
    </button>
  );
}

/* ──────────────────────────────── Inline notice ───────────────────────────── */

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "error" | "success" | "warning";
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-brand/20 bg-brand/[0.06] text-brand-deep",
    error: "border-red-200 bg-red-50/90 text-red-700",
    success: "border-emerald-200 bg-emerald-50/90 text-emerald-700",
    warning: "border-amber-200 bg-amber-50/90 text-amber-800",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-2xl border px-4 py-3 text-[0.875rem]", tones[tone], className)}>
      {title && <p className="font-medium">{title}</p>}
      {children && <div className={cn(title && "mt-1", "leading-[1.55] opacity-90")}>{children}</div>}
    </div>
  );
}

/** "3 minutes ago" from an ISO date. */
export function timeAgo(iso: string): string {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return format.format(-Math.round(seconds / size), unit);
  }
  return "just now";
}

/** Relative time rendered after mount (server and browser clocks differ). */
export function TimeAgo({ iso }: { iso: string }) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    setLabel(timeAgo(iso));
    const id = window.setInterval(() => setLabel(timeAgo(iso)), 60_000);
    return () => window.clearInterval(id);
  }, [iso]);
  return <time dateTime={iso} title={new Date(iso).toLocaleString()}>{label || "—"}</time>;
}
