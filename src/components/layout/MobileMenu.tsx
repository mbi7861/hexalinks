"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, type Variants } from "framer-motion";
import { navLinks } from "@/data/navigation";
import { CONTACT_INFO, COMPANY, hasEmail } from "@/data/site";
import Logo from "@/components/brand/Logo";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { useLenis } from "@/providers/SmoothScrollProvider";
import { promptInstall, refreshInstalled, usePwaInstall } from "@/lib/pwa-install";

interface MobileMenuProps {
  onClose: () => void;
}

/**
 * Full-screen mobile navigation. Panel wipes in from the right, links cascade,
 * scroll is locked behind it, Escape closes and focus is trapped to the panel.
 */
export default function MobileMenu({ onClose }: MobileMenuProps) {
  const pathname = usePathname() ?? "/";
  const reduced = useReducedMotionSafe();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // "Install the app": shown only while the app isn't installed on this device.
  const install = usePwaInstall();
  const [iosSteps, setIosSteps] = useState(false);
  const showInstall = !install.installed && (install.canPrompt || install.iosManual);
  useEffect(() => {
    void refreshInstalled();
  }, []);

  // Smooth scroll would keep gliding the page underneath the open panel.
  const lenis = useLenis();
  useEffect(() => {
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

  // Lock body scroll, compensating for the scrollbar so the page doesn't jump.
  useEffect(() => {
    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPadding;
    };
  }, []);

  // Escape to close, Tab cycles inside the panel.
  useEffect(() => {
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])'
      );
      if (!focusables || focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const panel: Variants = {
    hidden: reduced ? { opacity: 0 } : { opacity: 0, clipPath: "inset(0 0 0 100%)" },
    visible: {
      opacity: 1,
      clipPath: "inset(0 0 0 0%)",
      transition: { duration: reduced ? 0.2 : 0.7, ease: [0.83, 0, 0.17, 1] },
    },
    exit: {
      opacity: reduced ? 0 : 1,
      clipPath: "inset(0 0 0 100%)",
      transition: { duration: reduced ? 0.15 : 0.5, ease: [0.83, 0, 0.17, 1] },
    },
  };

  const list: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: reduced ? 0 : 0.06, delayChildren: reduced ? 0 : 0.18 } },
    exit: {},
  };

  const item: Variants = {
    hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 34 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduced ? 0.2 : 0.7, ease: [0.16, 1, 0.3, 1] },
    },
    exit: { opacity: 0, transition: { duration: 0.2 } },
  };

  return (
    <motion.div
      ref={panelRef}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      data-surface="brand"
      data-lenis-prevent
      variants={panel}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="nx-noise fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-white text-ink lg:hidden"
    >
      {/* Ambient brand wash so the panel isn't a flat black rectangle. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-1/3 top-0 h-[70vh] w-[110vw] rounded-full opacity-[0.12] blur-[90px]"
        style={{ background: "radial-gradient(circle, #E51B23 0%, transparent 70%)" }}
      />

      <div className="relative z-10 flex h-[4.5rem] shrink-0 items-center justify-between px-gutter">
        <Link href="/" onClick={onClose} aria-label="Hexalinks — home">
          <Logo idSuffix="menu" />
        </Link>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition-colors duration-300 hover:border-line-strong"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
            <line x1="2" y1="2" x2="14" y2="14" />
            <line x1="14" y1="2" x2="2" y2="14" />
          </svg>
        </button>
      </div>

      <nav aria-label="Mobile" className="relative z-10 flex flex-1 flex-col justify-center px-gutter py-10">
        <motion.ul variants={list} initial="hidden" animate="visible" exit="exit" className="space-y-1">
          {navLinks.map((link, i) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <motion.li key={link.href} variants={item} className="overflow-hidden">
                <Link
                  href={link.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className="group flex items-baseline gap-4 py-2.5"
                >
                  <span className="w-7 shrink-0 pt-1 text-[0.6875rem] font-medium tabular-nums tracking-[0.16em] text-ink-faint">
                    0{i + 1}
                  </span>
                  <span
                    className={
                      "text-[clamp(2.25rem,10vw,3.25rem)] font-medium leading-[1.05] tracking-[-0.035em] transition-colors duration-300 " +
                      (active ? "text-ink" : "text-ink/60 group-hover:text-ink")
                    }
                  >
                    {link.label}
                  </span>
                  {active && (
                    <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                  )}
                </Link>
              </motion.li>
            );
          })}
        </motion.ul>
      </nav>

      <motion.div
        variants={item}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="relative z-10 shrink-0 border-t border-line px-gutter py-8"
      >
        <Link href="/contact" onClick={onClose} className="nx-cta nx-cta--solid w-full">
          <span>Get Started</span>
          <span className="nx-arrow" aria-hidden="true">↗</span>
        </Link>

        {showInstall && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => (install.canPrompt ? void promptInstall() : setIosSteps((open) => !open))}
              aria-expanded={install.canPrompt ? undefined : iosSteps}
              className="nx-cta nx-cta--outline w-full"
            >
              <span>Install the app</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M3 13h10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {install.iosManual && iosSteps && (
              <p className="mt-3 text-[0.8125rem] leading-[1.6] text-ink-dim">
                On iPhone and iPad: tap the <span className="font-medium text-ink">Share</span> button, then{" "}
                <span className="font-medium text-ink">Add to Home Screen</span>.
              </p>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-1.5 text-[0.8125rem] text-ink-dim">
          <p>{CONTACT_INFO.location}</p>
          {hasEmail && (
            <a href={`mailto:${CONTACT_INFO.email}`} className="w-fit text-ink transition-opacity hover:opacity-70">
              {CONTACT_INFO.email}
            </a>
          )}
          {CONTACT_INFO.linkedin && (
            <a
              href={CONTACT_INFO.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="w-fit text-ink transition-opacity hover:opacity-70"
            >
              {COMPANY.name} on LinkedIn ↗
            </a>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
