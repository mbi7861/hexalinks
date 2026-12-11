"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import Logo from "@/components/brand/Logo";
import { useLiquidSurface } from "@/components/experience/useLiquidSurface";
import { footerGroups, type NavLink } from "@/data/navigation";
import { COMPANY, CONTACT_INFO } from "@/data/site";
import { gsap, MQ, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { useLenis } from "@/providers/SmoothScrollProvider";
import { cn } from "@/lib/utils";

/**
 * The brand gradient (same stops as .nx-gradient-text). The shader's top edge
 * resolves to these colours at x = 0, 0.444 and 1, so the SVG lip joins it
 * seamlessly — see brandGradient() in liquidShaders.ts.
 */
// Brand stops × 0.88 (BACKGROUND_SHADE in liquidShaders.ts) for a slightly deeper footer.
const LIP_STOPS = [
  { offset: 0, color: "#9E0F17" },
  { offset: 0.444, color: "#C8151D" },
  { offset: 1, color: "#E51B23" },
];
const FOOTER_GRADIENT = "linear-gradient(100deg, #9E0F17 0%, #C8151D 40%, #E51B23 100%)";

/** Link whose label rolls up and is replaced by a bright copy on hover. */
function RollLink({ href, children }: { href: string; children: ReactNode }) {
  // The roll lives in its own clipped span, so the link itself can grow a 44px tap target on touch screens.
  const inner = (
    <span className="relative inline-flex overflow-hidden">
      <span className="block transition-transform duration-500 ease-out-expo group-hover:-translate-y-full group-focus-visible:-translate-y-full">
        {children}
      </span>
      <span
        aria-hidden="true"
        className="absolute left-0 top-full block text-white transition-transform duration-500 ease-out-expo group-hover:-translate-y-full group-focus-visible:-translate-y-full"
      >
        {children}
      </span>
    </span>
  );
  const className = "group inline-flex text-[0.9375rem] leading-[1.35] text-white/80 [@media(pointer:coarse)]:py-3";

  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {inner}
      </Link>
    );
  }
  const external = href.startsWith("http");
  return (
    <a href={href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {inner}
    </a>
  );
}

/**
 * The closing act of every page, sized to fit in a single viewport.
 *
 *  - The top edge arrives as a liquid dome that flattens as the footer scrolls in.
 *  - One WebGL canvas paints the whole surface: a slow liquid in the brand
 *    gradient, a glow that follows the cursor, and the "Hexalinks" wordmark as
 *    liquid chrome. Moving the pointer drags the letters through a flowmap
 *    simulation; on scroll-in they rise out of the surface.
 *  - Rolling links and a smooth back-to-top.
 *
 * Without WebGL (or under reduced motion) the wordmark falls back to a static gradient.
 */
export default function Footer({ serviceLinks }: { serviceLinks: NavLink[] }) {
  const year = new Date().getFullYear();
  const lenis = useLenis();

  const wrapRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordmarkRef = useRef<HTMLParagraphElement>(null);
  const edgeRef = useRef<SVGPathElement>(null);
  const liquid = useLiquidSurface({
    containerRef: footerRef,
    canvasRef,
    wordmarkRef,
    wordmarkText: COMPANY.shortName,
    theme: "brand",
  });

  // ---- Scroll choreography ----
  useGSAP(
    () => {
      const footer = footerRef.current;
      if (!footer) return;
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        // Liquid lip: a dome that flattens as the footer arrives.
        gsap.fromTo(
          edgeRef.current,
          { attr: { d: "M0,100 Q50,-10 100,100 Z" } },
          {
            attr: { d: "M0,100 Q50,100 100,100 Z" },
            ease: "none",
            scrollTrigger: { trigger: footer, start: "top bottom", end: "top 30%", scrub: 0.6 },
          }
        );

        gsap.from("[data-footer-reveal]", {
          y: 50,
          opacity: 0,
          duration: 1.1,
          stagger: 0.07,
          scrollTrigger: { trigger: footer, start: "top 80%", once: true },
        });

      });
    },
    { scope: wrapRef }
  );

  const backToTop = () => {
    if (lenis) lenis.scrollTo(0, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <div ref={wrapRef} className="relative">
      {/* Liquid lip above the footer. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-full h-[10vh] w-full translate-y-px"
      >
        <defs>
          <linearGradient id="footer-lip" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">
            {LIP_STOPS.map((stop) => (
              <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </linearGradient>
        </defs>
        <path ref={edgeRef} d="M0,100 Q50,100 100,100 Z" fill="url(#footer-lip)" />
      </svg>

      <footer
        ref={footerRef}
        className="relative isolate overflow-hidden text-white"
        style={{ backgroundImage: FOOTER_GRADIENT }}
      >
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        {!liquid && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(60% 50% at 20% 30%, rgba(255,196,0,0.25), transparent 70%), radial-gradient(50% 60% at 85% 75%, rgba(181,18,27,0.35), transparent 70%)",
            }}
          />
        )}

        {/* Full-viewport footer: content at the top, wordmark + bottom bar on the bottom edge. */}
        <div
          data-footer-inner
          className="relative z-10 mx-auto flex min-h-[100svh] max-w-shell flex-col px-gutter pb-6 pt-14 md:pt-20"
        >
          {/* ---------- Top: statement | navigation + back to top ---------- */}
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <div data-footer-reveal>
                <Logo idSuffix="footer" tone="light" className="[&_img]:h-16" />
              </div>
              <p
                data-footer-reveal
                className="mt-6 max-w-[24ch] text-[clamp(1.5rem,2.6vw,2.25rem)] font-medium leading-[1.08] tracking-[-0.03em] text-white"
              >
                {COMPANY.summary}
              </p>
              {CONTACT_INFO.streetAddress && (
                <address data-footer-reveal className="mt-6 text-[0.9375rem] not-italic leading-[1.6] text-white/80">
                  {CONTACT_INFO.streetAddress}
                  <br />
                  {COMPANY.city} {COMPANY.region} {CONTACT_INFO.postalCode}, {COMPANY.country}
                </address>
              )}
            </div>

            <div className="flex flex-col gap-10 lg:col-span-7">
              <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
                {footerGroups(serviceLinks).map((group) => (
                  <div key={group.title} data-footer-reveal>
                    <p className="text-eyebrow uppercase text-white/65">{group.title}</p>
                    <ul className="mt-4 space-y-2.5 [@media(pointer:coarse)]:mt-1 [@media(pointer:coarse)]:space-y-0">
                      {group.links.map((link) => (
                        <li key={`${group.title}-${link.label}`}>
                          <RollLink href={link.href}>{link.label}</RollLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>

              <div data-footer-reveal className="flex lg:justify-end">
                <button
                  type="button"
                  onClick={backToTop}
                  className="group inline-flex items-center gap-3 rounded-full border border-white/35 py-2 pl-5 pr-2 text-[0.8125rem] font-medium text-white transition-colors duration-500 hover:border-white hover:bg-white/10"
                >
                  Back to top
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 transition-transform duration-500 ease-out-expo group-hover:-translate-y-1">
                    ↑
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-auto pt-10 md:pt-14">
          {/* ---------- Liquid wordmark ---------- */}
          <p
            ref={wordmarkRef}
            aria-hidden="true"
            className={cn(
              "select-none whitespace-nowrap text-[clamp(4.5rem,min(22.5vw,34vh),22rem)] font-medium leading-[0.8] tracking-[-0.06em]",
              liquid
                ? "text-transparent"
                : "bg-gradient-to-b from-white to-white/40 bg-clip-text text-transparent"
            )}
          >
            {COMPANY.shortName}
          </p>

          {/* ---------- Bottom bar ---------- */}
          <div className="mt-8 flex flex-col gap-3 border-t border-white/20 pt-5 text-[0.8125rem] text-white/75 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {year} {COMPANY.name}. All rights reserved.
            </p>
            <p className="flex items-center gap-4">
              <span>{COMPANY.positioning}</span>
              <span aria-hidden="true" className="h-3 w-px bg-white/30" />
              {[
                { href: "/privacy", label: "Privacy" },
                { href: "/cookies", label: "Cookies" },
                { href: "/terms", label: "Terms" },
              ].map((link) => (
                <Link key={link.href} href={link.href} className="nx-underline text-white/90 hover:text-white">
                  {link.label}
                </Link>
              ))}
            </p>
          </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
