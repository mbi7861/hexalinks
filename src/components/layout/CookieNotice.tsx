"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

const STORAGE_KEY = "nx-cookie-notice";

/**
 * An informational cookie notice — not a consent banner. The public site sets
 * no optional cookies, so there is nothing to accept or reject; this simply
 * says so once, links to the Cookie Policy, and remembers that it was
 * dismissed (in localStorage, listed in the policy).
 */
export default function CookieNotice() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(STORAGE_KEY) === "dismissed";
    } catch {
      /* storage blocked — show the notice for this visit */
    }
    if (dismissed) return;
    const timer = window.setTimeout(() => setOpen(true), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open || !cardRef.current || prefersReducedMotion()) return;
    gsap.fromTo(cardRef.current, { y: 40, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: "nx.expo" });
  }, [open]);

  const dismiss = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, "dismissed");
    } catch {
      /* storage blocked — it just shows again next visit */
    }
    if (!cardRef.current || prefersReducedMotion()) return setOpen(false);
    gsap.to(cardRef.current, { y: 30, opacity: 0, duration: 0.45, ease: "power2.in", onComplete: () => setOpen(false) });
  };

  // No need to explain the policy on the policy page itself.
  if (!open || pathname === "/cookies") return null;

  // z-[55]: above the navbar (z-50) but below the open mobile menu (z-[60]), an
  // aria-modal dialog nothing else may sit on top of.
  return (
    <div
      ref={cardRef}
      role="region"
      aria-label="Cookie notice"
      className="fixed bottom-3 left-3 right-3 z-[55] sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-[24rem]"
    >
      {/* On phones it's a slim one-row bar, so it never hides the hero CTAs; the full card from sm up. */}
      <div className="relative overflow-hidden rounded-[1.4rem] border border-white/80 bg-white/85 p-3 pl-4 shadow-[0_30px_80px_-30px_rgba(22,24,27,0.45)] backdrop-blur-xl sm:p-5">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-brand/15 blur-2xl" />
        <div className="relative flex items-center gap-3 sm:grid sm:grid-cols-[2.5rem_1fr] sm:items-start sm:gap-x-4">
          <span aria-hidden="true" className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-sweep text-white shadow-[0_10px_24px_-12px_rgba(181,18,27,0.8)] sm:row-span-2 sm:flex">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 5 6v5c0 4.4 3 8.4 7 9.5 4-1.1 7-5.1 7-9.5V6l-7-3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="hidden text-[0.9375rem] font-medium tracking-[-0.01em] text-ink sm:block">No tracking cookies here</p>
            <p className="text-[0.8125rem] leading-[1.55] text-ink-dim sm:mt-1">
              <span className="sm:hidden">No tracking cookies here. </span>
              <span className="hidden sm:inline">We don&apos;t use analytics or advertising cookies. Your browser only remembers small settings, like sound. </span>
              <Link href="/cookies" className="nx-underline font-medium text-brand-deep">
                Cookie Policy
              </Link>
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-brand-deep px-4 text-[0.8125rem] font-medium text-white transition-colors duration-300 hover:bg-brand sm:col-start-2 sm:mt-4 sm:justify-self-start"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
