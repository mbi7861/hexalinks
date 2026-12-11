"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { navLinks } from "@/data/navigation";
import { cn } from "@/lib/utils";
import Logo from "@/components/brand/Logo";
import MobileMenu from "./MobileMenu";
import SoundToggle from "@/components/experience/SoundToggle";

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setHidden(y > 160 && y > lastScrollY.current);
      lastScrollY.current = y;
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Never leave the bar hidden while the mobile menu is open.
  useEffect(() => {
    if (menuOpen) setHidden(false);
  }, [menuOpen]);

  return (
    <>
      <header
        data-nav-theme="brand"
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-out-expo",
          hidden && !menuOpen ? "-translate-y-full" : "translate-y-0"
        )}
      >
        {/* Glass layer fades in on scroll rather than snapping. */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 border-b transition-opacity duration-500 ease-out-expo",
            scrolled ? "opacity-100" : "opacity-0",
            "border-line bg-white/80 backdrop-blur-xl"
          )}
        />

        <nav
          aria-label="Primary"
          className={cn(
            "relative mx-auto flex h-[4.5rem] max-w-shell items-center justify-between px-gutter text-ink"
          )}
        >
          <Link
            href="/"
            aria-label="Hexalinks — home"
            className="relative z-10 -m-2 p-2 transition-opacity duration-300 hover:opacity-70"
          >
            <Logo idSuffix="nav" />
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative rounded-full px-4 py-2 text-[0.875rem] font-medium tracking-[-0.01em] transition-colors duration-300",
                    active ? "text-ink" : "text-ink-dim hover:text-ink"
                  )}
                >
                  {link.label}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-4 bottom-1 h-px origin-left scale-x-0 bg-current transition-transform duration-500 ease-out-expo group-hover:scale-x-100",
                      active && "scale-x-100"
                    )}
                  />
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <SoundToggle />
            <Link
              href="/contact"
              className="nx-cta nx-cta--solid hidden !px-5 !py-3 !text-[0.8125rem] lg:inline-flex"
            >
              <span>Get Started</span>
              <span className="nx-arrow" aria-hidden="true">
                ↗
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="group relative flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink transition-colors duration-300 hover:border-line-strong lg:hidden"
            >
              <span
                aria-hidden="true"
                className="flex flex-col items-end gap-[5px] transition-all duration-500 ease-out-expo group-hover:gap-[7px]"
              >
                <span className="block h-px w-[18px] bg-current" />
                <span className="block h-px w-[12px] bg-current transition-[width] duration-500 ease-out-expo" />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <MobileMenu key="mobile-menu" onClose={() => setMenuOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
