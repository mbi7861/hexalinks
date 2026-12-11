"use client";

import { useSyncExternalStore } from "react";

/**
 * "Install the app" for the mobile drawer.
 *
 * The browser decides when the site can be installed (manifest in
 * src/app/manifest.ts). The install event is saved but never prevented, so a
 * first-time visitor still gets the browser's own prompt; the drawer item only
 * appears while the app isn't installed, and goes away once it is.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type RelatedApp = { platform: string; url?: string };

export interface PwaInstallState {
  /** Chrome/Edge/Samsung Internet: the saved install prompt is ready for a tap. */
  canPrompt: boolean;
  /** iPhone/iPad: browsers there have no install prompt, only Share → Add to Home Screen. */
  iosManual: boolean;
  /** Installed on this device, or this page is running inside the installed app. */
  installed: boolean;
}

const HIDDEN: PwaInstallState = { canPrompt: false, iosManual: false, installed: false };

let deferred: BeforeInstallPromptEvent | null = null;
let state: PwaInstallState = HIDDEN;
const listeners = new Set<() => void>();

function update(next: Partial<PwaInstallState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Live check: asks the browser whether the app is installed on this device right now. */
export async function refreshInstalled(): Promise<void> {
  if (typeof window === "undefined") return;
  if (isStandalone()) {
    update({ installed: true, canPrompt: false, iosManual: false });
    return;
  }
  const getInstalledRelatedApps = (navigator as Navigator & { getInstalledRelatedApps?: () => Promise<RelatedApp[]> })
    .getInstalledRelatedApps;
  if (!getInstalledRelatedApps) return;
  try {
    const apps = await getInstalledRelatedApps.call(navigator);
    // Uninstalled apps drop out of this list, so the drawer item comes back on its own.
    update({ installed: apps.length > 0 });
  } catch {
    // Not supported in this browser — rely on the install events instead.
  }
}

/** Opens the browser's install dialog. The saved prompt can be used once per page load. */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const event = deferred;
  if (!event) return "unavailable";
  deferred = null;
  update({ canPrompt: false });
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === "accepted") update({ installed: true });
    return outcome;
  } catch {
    return "unavailable";
  }
}

// Listen from the moment the client bundle loads: the browser can fire this before React hydrates.
if (typeof window !== "undefined") {
  state = { canPrompt: false, iosManual: isIos() && !isStandalone(), installed: isStandalone() };
  window.addEventListener("beforeinstallprompt", (event) => {
    // Saved, not prevented, so the browser's own first-visit prompt still shows.
    deferred = event as BeforeInstallPromptEvent;
    update({ canPrompt: true, installed: false });
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    update({ canPrompt: false, installed: true });
  });
  void refreshInstalled();
}

export function usePwaInstall(): PwaInstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => HIDDEN
  );
}
