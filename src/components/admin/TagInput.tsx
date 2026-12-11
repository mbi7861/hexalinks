"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

/** Chip input: Enter or comma adds, Backspace removes the last, pasting "a, b" adds both. Case-insensitive de-dupe. */
export default function TagInput({
  tags,
  onChange,
  max,
  maxLength,
  error,
  label = "Add a tag",
  compact = false,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  max: number;
  /** Characters per tag. */
  maxLength: number;
  error?: string;
  label?: string;
  /** Smaller field without the helper line. */
  compact?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const full = tags.length >= max;

  const add = (raw: string) => {
    const pieces = raw
      .split(",")
      .map((piece) => piece.trim().slice(0, maxLength))
      .filter(Boolean);
    if (pieces.length === 0) return;
    const next = [...tags];
    for (const piece of pieces) {
      if (next.length >= max) break;
      if (!next.some((tag) => tag.toLowerCase() === piece.toLowerCase())) next.push(piece);
    }
    onChange(next);
    setDraft("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === "Enter" || event.key === ",") && draft.trim()) {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && tags.length) {
      onChange(tags.slice(0, -1));
    }
  };

  return (
    <div>
      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          "flex cursor-text flex-wrap items-center gap-2 rounded-xl border bg-white px-3 transition-colors duration-300 focus-within:border-brand-soft",
          compact ? "min-h-[3rem] py-2" : "min-h-[3.5rem] py-2.5",
          error ? "border-danger/70" : "border-line hover:border-line-strong"
        )}
      >
        {tags.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full border border-brand/20 bg-brand/[0.07] py-1 pl-3 pr-1 text-[0.8125rem] text-brand-deep">
            {tag}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onChange(tags.filter((item) => item !== tag));
              }}
              aria-label={`Remove ${tag}`}
              className="flex h-5 w-5 items-center justify-center rounded-full text-brand-deep/70 hover:bg-brand/15 hover:text-brand-deep"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={draft}
          disabled={full}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => draft.trim() && add(draft)}
          onPaste={(event) => {
            const text = event.clipboardData.getData("text");
            if (text.includes(",")) {
              event.preventDefault();
              add(text);
            }
          }}
          aria-label={label}
          placeholder={full ? "Tag limit reached" : tags.length ? "Add another…" : "Type a tag and press Enter"}
          className="min-w-[10rem] flex-1 bg-transparent py-1 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:outline-none"
        />
      </div>
      {(error || !compact) && (
        <div className="mt-2 flex justify-between text-[0.8125rem]">
          {error ? (
            <p role="alert" className="text-danger">
              {error}
            </p>
          ) : (
            <p className="text-ink-faint">Press Enter or comma to add. Backspace removes the last.</p>
          )}
          <span className="tabular-nums text-ink-faint">
            {tags.length}/{max}
          </span>
        </div>
      )}
    </div>
  );
}
