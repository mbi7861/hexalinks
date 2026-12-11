"use client";

import { forwardRef, useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface BaseFieldProps {
  label: string;
  error?: string;
  hint?: string | null;
  optional?: boolean;
  className?: string;
}

interface TextFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> {}

/**
 * Text input with a label that lifts to the top border on focus or once the
 * field has a value. Errors are wired through `aria-describedby` and announced
 * politely, so screen readers get the same feedback the eye does.
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ label, error, hint, optional, className, id, value, ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    const hintId = `${fieldId}-hint`;

    return (
      <div className={cn("relative", className)}>
        <div className="group relative">
          <input
            ref={ref}
            id={fieldId}
            value={value}
            aria-invalid={error ? true : undefined}
            aria-describedby={cn(error && errorId, hint && hintId) || undefined}
            placeholder=" "
            className={cn(
              "peer w-full rounded-xl border bg-white px-4 pb-2.5 pt-6 text-[0.9375rem] text-ink",
              "transition-colors duration-300 placeholder:text-transparent",
              "focus:bg-white focus:outline-none",
              error
                ? "border-danger/70 focus:border-danger"
                : "border-line hover:border-line-strong focus:border-brand"
            )}
            {...props}
          />
          <label
            htmlFor={fieldId}
            className={cn(
              // Resting state (field has a value): small, pinned to the top.
              "pointer-events-none absolute left-4 top-2 origin-left text-[0.75rem] text-ink-dim",
              "transition-all duration-300 ease-out-expo",
              // Empty and unfocused: sits inside the field like a placeholder.
              "peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[0.9375rem]",
              // Focused: always lifts back up.
              "peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[0.75rem] peer-focus:text-brand-deep"
            )}
          >
            {label}
            {optional && <span className="ml-1.5 text-ink-faint">Optional</span>}
          </label>

          {/* Accent rule that widens as the field takes focus. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-0 h-px origin-center scale-x-0 bg-brand-sweep transition-transform duration-500 ease-out-expo peer-focus:scale-x-100"
          />
        </div>

        {error ? (
          <p id={errorId} role="alert" className="mt-2 text-[0.8125rem] text-danger">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="mt-2 text-[0.8125rem] text-ink-faint">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);
TextField.displayName = "TextField";

interface TextAreaFieldProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> {
  /** Rendered under the field, e.g. a character counter. */
  footer?: ReactNode;
}

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  ({ label, error, hint, optional, className, id, footer, ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    const hintId = `${fieldId}-hint`;

    return (
      <div className={cn("relative", className)}>
        <div className="group relative">
          <textarea
            ref={ref}
            id={fieldId}
            aria-invalid={error ? true : undefined}
            aria-describedby={cn(error && errorId, hint && hintId) || undefined}
            className={cn(
              "peer w-full resize-y rounded-xl border bg-white px-4 pb-3 pt-7 text-[0.9375rem] leading-[1.6] text-ink",
              "min-h-[9rem] transition-colors duration-300 placeholder:text-ink-faint",
              "focus:bg-white focus:outline-none",
              error
                ? "border-danger/70 focus:border-danger"
                : "border-line hover:border-line-strong focus:border-brand"
            )}
            {...props}
          />
          {/* Placed after the textarea so `peer-focus:` can reach it. */}
          <label
            htmlFor={fieldId}
            className="pointer-events-none absolute left-4 top-2 z-10 text-[0.75rem] text-ink-dim transition-colors duration-300 peer-focus:text-brand-deep"
          >
            {label}
            {optional && <span className="ml-1.5 text-ink-faint">Optional</span>}
          </label>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-0 h-px origin-center scale-x-0 bg-brand-sweep transition-transform duration-500 ease-out-expo peer-focus:scale-x-100"
          />
        </div>

        <div className="mt-2 flex items-start justify-between gap-4">
          {error ? (
            <p id={errorId} role="alert" className="text-[0.8125rem] text-danger">
              {error}
            </p>
          ) : hint ? (
            <p id={hintId} className="text-[0.8125rem] text-ink-faint">
              {hint}
            </p>
          ) : (
            <span />
          )}
          {footer}
        </div>
      </div>
    );
  }
);
TextAreaField.displayName = "TextAreaField";
