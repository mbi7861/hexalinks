"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Howl } from "howler";

export type SoundName = "hover" | "click" | "whoosh" | "on" | "off";

interface SoundState {
  enabled: boolean;
  toggle: () => void;
  play: (name: SoundName) => void;
}

const SoundContext = createContext<SoundState>({
  enabled: false,
  toggle: () => {},
  play: () => {},
});

export function useSound() {
  return useContext(SoundContext);
}

const STORAGE_KEY = "nx-sound";
const AMBIENT_VOLUME = 0.22;

const VOLUMES: Record<SoundName, number> = {
  hover: 0.35,
  click: 0.55,
  whoosh: 0.5,
  on: 0.6,
  off: 0.6,
};

/** Elements that make a sound when the pointer enters or clicks them. */
const INTERACTIVE = 'a[href], button:not([disabled]), [role="button"], [data-sound]';

/**
 * UI sound design, via Howler.
 *
 * Off by default — sound on a website should always be the visitor's choice.
 * Howler (and the audio files) only load once someone turns it on, and the
 * preference is remembered.
 *
 * Components don't wire sounds individually: a single delegated listener plays
 * a soft tick when the pointer enters any link or button and a click on press.
 * Opt an element out with data-sound="none". Page transitions call
 * play("whoosh") directly.
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const howls = useRef<Partial<Record<SoundName, Howl>>>({});
  const ambient = useRef<Howl | null>(null);
  const loading = useRef<Promise<void> | null>(null);
  const enabledRef = useRef(false);

  const load = useCallback(() => {
    if (!loading.current) {
      loading.current = import("howler").then(({ Howl }) => {
        (Object.keys(VOLUMES) as SoundName[]).forEach((name) => {
          howls.current[name] = new Howl({ src: [`/sounds/${name}.wav`], volume: VOLUMES[name] });
        });
        ambient.current = new Howl({ src: ["/sounds/ambient.wav"], loop: true, volume: 0 });
      });
    }
    return loading.current;
  }, []);

  const startAmbient = useCallback(() => {
    const track = ambient.current;
    if (!track) return;
    if (!track.playing()) track.play();
    track.fade(track.volume(), AMBIENT_VOLUME, 1600);
  }, []);

  const stopAmbient = useCallback(() => {
    const track = ambient.current;
    if (!track || !track.playing()) return;
    track.fade(track.volume(), 0, 700);
    track.once("fade", () => {
      if (!enabledRef.current) track.pause();
    });
  }, []);

  const play = useCallback((name: SoundName) => {
    if (!enabledRef.current) return;
    howls.current[name]?.play();
  }, []);

  const apply = useCallback(
    async (next: boolean) => {
      enabledRef.current = next;
      setEnabled(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
      } catch {
        // Private mode — the preference just won't persist.
      }
      if (next) {
        await load();
        howls.current.on?.play();
        startAmbient();
      } else {
        howls.current.off?.play();
        stopAmbient();
      }
    },
    [load, startAmbient, stopAmbient]
  );

  const toggle = useCallback(() => {
    void apply(!enabledRef.current);
  }, [apply]);

  // Restore the saved preference. Browsers block audio until the first user
  // gesture; Howler unlocks itself on that gesture, so the ambient bed simply
  // starts on the visitor's first click or key press.
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      saved = null;
    }
    if (saved !== "on") return;
    enabledRef.current = true;
    setEnabled(true);
    void load().then(startAmbient);
  }, [load, startAmbient]);

  // Delegated hover + click sounds.
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let lastTarget: Element | null = null;
    let lastHover = 0;

    const soundTarget = (event: Event) => {
      const element = (event.target as Element | null)?.closest?.(INTERACTIVE);
      if (!element || element.getAttribute("data-sound") === "none") return null;
      return element;
    };

    const handleOver = (event: PointerEvent) => {
      if (!enabledRef.current || !finePointer.matches) return;
      const element = soundTarget(event);
      if (!element || element === lastTarget) return;
      lastTarget = element;
      const now = performance.now();
      if (now - lastHover < 70) return;
      lastHover = now;
      howls.current.hover?.play();
    };

    const handleOut = (event: PointerEvent) => {
      const element = soundTarget(event);
      if (element && !element.contains(event.relatedTarget as Node | null)) lastTarget = null;
    };

    const handleClick = (event: MouseEvent) => {
      if (!enabledRef.current) return;
      const element = soundTarget(event);
      // The sound toggle plays its own on/off chime.
      if (!element || element.hasAttribute("data-sound-toggle")) return;
      howls.current.click?.play();
    };

    const handleVisibility = () => {
      // Only once Howler has been loaded — never pull it in just for this.
      if (!loading.current) return;
      void loading.current
        .then(() => import("howler"))
        .then(({ Howler }) => Howler.mute(document.hidden));
    };

    document.addEventListener("pointerover", handleOver, { passive: true });
    document.addEventListener("pointerout", handleOut, { passive: true });
    document.addEventListener("click", handleClick, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("pointerover", handleOver);
      document.removeEventListener("pointerout", handleOut);
      document.removeEventListener("click", handleClick);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const value = useMemo(() => ({ enabled, toggle, play }), [enabled, toggle, play]);

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}
