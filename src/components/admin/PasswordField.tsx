"use client";

import { forwardRef, useId, useState, type InputHTMLAttributes } from "react";
import { evaluatePassword } from "@/lib/auth/password-policy";
import { cn } from "@/lib/utils";

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> {
  label: string;
  error?: string;
  className?: string;
}

/** Password input with a floating label, show/hide toggle and a Caps Lock warning. */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  ({ label, error, className, id, onKeyUp, onBlur, ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const [visible, setVisible] = useState(false);
    const [capsLock, setCapsLock] = useState(false);

    return (
      <div className={cn("relative", className)}>
        <div className="relative">
          <input
            ref={ref}
            id={fieldId}
            type={visible ? "text" : "password"}
            placeholder=" "
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${fieldId}-error` : undefined}
            onKeyUp={(event) => {
              setCapsLock(event.getModifierState("CapsLock"));
              onKeyUp?.(event);
            }}
            onBlur={(event) => {
              setCapsLock(false);
              onBlur?.(event);
            }}
            className={cn(
              "peer w-full rounded-xl border bg-white px-4 pb-2.5 pr-14 pt-6 text-[0.9375rem] text-ink transition-colors duration-300 placeholder:text-transparent focus:outline-none",
              error ? "border-danger/70 focus:border-danger" : "border-line hover:border-line-strong focus:border-brand"
            )}
            {...props}
          />
          <label
            htmlFor={fieldId}
            className={cn(
              "pointer-events-none absolute left-4 top-2 origin-left text-[0.6875rem] text-ink-dim transition-all duration-300 ease-out-expo",
              "peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[0.9375rem]",
              "peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[0.6875rem] peer-focus:text-brand"
            )}
          >
            {label}
          </label>
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-faint transition-colors duration-300 hover:bg-paper-3 hover:text-ink"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {!visible && <path d="M4 20 20 4" />}
            </svg>
          </button>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-0 h-px origin-center scale-x-0 bg-brand-sweep transition-transform duration-500 ease-out-expo peer-focus:scale-x-100"
          />
        </div>
        {error ? (
          <p id={`${fieldId}-error`} role="alert" className="mt-2 text-[0.8125rem] text-danger">
            {error}
          </p>
        ) : capsLock ? (
          <p className="mt-2 text-[0.8125rem] text-amber-600">Caps Lock is on.</p>
        ) : null}
      </div>
    );
  }
);
PasswordField.displayName = "PasswordField";

/** Live rule checklist for a new password. */
export function PasswordChecklist({ password }: { password: string }) {
  const { rules } = evaluatePassword(password);
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2" aria-label="Password requirements">
      {rules.map((rule) => (
        <li
          key={rule.id}
          className={cn(
            "flex items-center gap-2 text-[0.8125rem] transition-colors duration-300",
            rule.met ? "text-emerald-600" : "text-ink-faint"
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[0.625rem] transition-all duration-300 ease-out-expo",
              rule.met ? "scale-100 border-emerald-500 bg-emerald-500 text-white" : "scale-90 border-line-strong"
            )}
          >
            {rule.met ? "✓" : ""}
          </span>
          {rule.label}
          <span className="sr-only">{rule.met ? "(met)" : "(not met)"}</span>
        </li>
      ))}
    </ul>
  );
}
