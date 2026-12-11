"use client";

import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

const LENGTH = 6;

/**
 * Six-box code input for emailed codes: digits only, auto-advance,
 * backspace steps back, arrow keys move, and pasting "123456" fills every box.
 * `onComplete` fires when the sixth digit lands.
 */
export default function OtpInput({
  value,
  onChange,
  onComplete,
  name,
  label = "Code from the email",
  error,
  autoFocus = false,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  /** Adds a hidden input so the code posts with a <form>. */
  name?: string;
  label?: string;
  error?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] ?? "");

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, LENGTH);
    onChange(clean);
    if (clean.length === LENGTH) onComplete?.(clean);
    return clean;
  };

  const setDigit = (index: number, digit: string) => {
    const chars = digits.slice();
    chars[index] = digit;
    const next = commit(chars.join(""));
    if (digit && index < LENGTH - 1) refs.current[Math.min(next.length, LENGTH - 1)]?.focus();
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      const chars = digits.slice();
      chars[index - 1] = "";
      commit(chars.join(""));
      refs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < LENGTH - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    event.preventDefault();
    const next = commit(pasted);
    refs.current[Math.min(next.length, LENGTH - 1)]?.focus();
  };

  return (
    <div>
      <p className="mb-2.5 text-[0.8125rem] font-medium text-ink-dim">{label}</p>
      <div role="group" aria-label={label} className="flex gap-2 sm:gap-2.5">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              refs.current[index] = el;
            }}
            value={digit}
            disabled={disabled}
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            pattern="[0-9]*"
            maxLength={1}
            aria-label={`Digit ${index + 1}`}
            aria-invalid={error ? true : undefined}
            onChange={(event) => setDigit(index, event.target.value.replace(/\D/g, "").slice(-1))}
            onKeyDown={(event) => onKeyDown(index, event)}
            onPaste={onPaste}
            onFocus={(event) => event.target.select()}
            className={cn(
              "h-14 w-full min-w-0 rounded-xl border bg-white text-center text-[1.5rem] font-medium tabular-nums text-ink transition-all duration-300 ease-out-expo focus:outline-none",
              digit ? "border-brand/40 shadow-[0_8px_20px_-14px_rgba(229,27,35,0.9)]" : "border-line",
              error ? "border-danger/70" : "focus:border-brand focus:ring-4 focus:ring-brand/15"
            )}
          />
        ))}
      </div>
      {name && <input type="hidden" name={name} value={value} />}
      {error && (
        <p role="alert" className="mt-2 text-[0.8125rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
