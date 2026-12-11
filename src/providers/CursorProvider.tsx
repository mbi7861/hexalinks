"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/** "idle" hides the custom cursor entirely and leaves the native one alone. */
export type CursorVariant = "idle" | "label";

interface CursorState {
  variant: CursorVariant;
  label: string;
  /** Show the labelled cursor disc. */
  setCursorLabel: (label: string) => void;
  /** Return to the native cursor. */
  clearCursor: () => void;
}

const CursorContext = createContext<CursorState>({
  variant: "idle",
  label: "",
  setCursorLabel: () => {},
  clearCursor: () => {},
});

export function CursorProvider({ children }: { children: ReactNode }) {
  const [variant, setVariant] = useState<CursorVariant>("idle");
  const [label, setLabel] = useState("");

  const setCursorLabel = useCallback((next: string) => {
    setLabel(next);
    setVariant("label");
  }, []);

  const clearCursor = useCallback(() => {
    setVariant("idle");
  }, []);

  const value = useMemo(
    () => ({ variant, label, setCursorLabel, clearCursor }),
    [variant, label, setCursorLabel, clearCursor]
  );

  return <CursorContext.Provider value={value}>{children}</CursorContext.Provider>;
}

export function useCursor() {
  return useContext(CursorContext);
}
